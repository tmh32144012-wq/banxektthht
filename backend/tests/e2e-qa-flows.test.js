import fs from 'fs';
import path from 'path';
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { resetMemoryStore } from '../src/repositories/store.js';
import { PRIVATE_LICENSE_DIR } from '../src/middleware/upload.js';

const app = createApp();

// Minimal valid 1x1 PNG buffer (valid magic bytes: 89 50 4E 47 0D 0A 1A 0A)
const VALID_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);
const FAKE_IMAGE = Buffer.from('not-really-an-image-just-plain-text-payload', 'utf8');

async function login(identifier, password = 'AutoLux@2026') {
  const res = await request(app).post('/api/auth/login').send({ identifier, password });
  return res;
}

describe('QA E2E — Toàn bộ luồng nghiệp vụ & Edge Cases', () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  it('Flow 1: Đăng ký Customer mới, nâng cấp từ Guest Lead, OTP & Favorites', async () => {
    // 1. Guest gửi báo giá nhanh trước -> tạo Guest Customer không có mật khẩu
    const leadRes = await request(app).post('/api/leads').send({
      hoTen: 'Trần QA Guest',
      soDienThoai: '0919888777',
      tinhThanh: 'Đà Nẵng',
      maPhienBan: 12,
      noiDungYeuCau: 'Báo giá CX-5 Đà Nẵng'
    });
    expect(leadRes.status).toBe(201);
    expect(leadRes.body.data.MaShowroom).toBe(3); // Đà Nẵng showroom

    // 2. Cùng SĐT đó đăng ký tài khoản Customer -> nâng cấp thành công
    const regRes = await request(app).post('/api/auth/register').send({
      hoTen: 'Trần QA Guest',
      soDienThoai: '0919888777',
      email: 'qa.guest@gmail.com',
      matKhau: 'Secret123!'
    });
    expect(regRes.status).toBe(201);
    const token = regRes.body.accessToken;

    // 3. Đăng ký trùng SĐT đã có mật khẩu -> 409
    const dupReg = await request(app).post('/api/auth/register').send({
      hoTen: 'Trần QA Dup',
      soDienThoai: '0919888777',
      matKhau: 'Secret123!'
    });
    expect(dupReg.status).toBe(409);

    // 4. Toggle favorites 2 lần (thêm rồi bỏ)
    const fav1 = await request(app).post('/api/auth/favorites/2').set('Authorization', `Bearer ${token}`);
    expect(fav1.status).toBe(200);
    expect(fav1.body.favorites).toContain(2);

    const fav2 = await request(app).post('/api/auth/favorites/2').set('Authorization', `Bearer ${token}`);
    expect(fav2.status).toBe(200);
    expect(fav2.body.favorites).not.toContain(2);

    // 5. Guest OTP request & verify
    const otpReq = await request(app).post('/api/auth/otp/request').send({ soDienThoai: '0919888777' });
    expect(otpReq.status).toBe(200);
    expect(otpReq.body.demoOtp).toMatch(/^\d{6}$/);

    const otpBad = await request(app).post('/api/auth/otp/verify').send({ soDienThoai: '0919888777', otp: '000000' });
    expect(otpBad.status).toBe(400);

    const otpOk = await request(app).post('/api/auth/otp/verify').send({
      soDienThoai: '0919888777',
      otp: otpReq.body.demoOtp
    });
    expect(otpOk.status).toBe(200);
    expect(otpOk.body.verified).toBe(true);
  });

  it('Flow 2: Upload ảnh GPLX thật vs giả mạo magic bytes + Quyền xem Private GPLX', async () => {
    const slot = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    slot.setHours(10, 30, 0, 0);

    // 1. Chọn "Tại nhà" nhưng thiếu địa chỉ -> 400
    const noAddr = await request(app).post('/api/test-drives').send({
      hoTen: 'Khách Tại Nhà',
      soDienThoai: '0977000111',
      maPhienBan: 2,
      maShowroom: 1,
      hinhThuc: 'Tại nhà',
      ngayGioHen: slot.toISOString()
    });
    expect(noAddr.status).toBe(400);

    // 2. Upload file giả mạo .jpg nhưng nội dung text -> bị magic bytes chặn 400
    const fakeUpload = await request(app)
      .post('/api/test-drives')
      .field('hoTen', 'Khách Fake File')
      .field('soDienThoai', '0977000112')
      .field('maPhienBan', '2')
      .field('maShowroom', '1')
      .field('hinhThuc', 'Tại Showroom')
      .field('ngayGioHen', slot.toISOString())
      .attach('anhGPLX', FAKE_IMAGE, { filename: 'fake.jpg', contentType: 'image/jpeg' });
    expect(fakeUpload.status).toBe(400);

    // 3. Upload ảnh PNG thật bởi Customer 1 (0988111222) -> 201 + chỉ Owner / Coordinator / Admin xem được
    const realUpload = await request(app)
      .post('/api/test-drives')
      .field('hoTen', 'Nguyễn Hoàng Nam')
      .field('soDienThoai', '0988111222')
      .field('maPhienBan', '2')
      .field('maShowroom', '1')
      .field('hinhThuc', 'Tại Showroom')
      .field('ngayGioHen', slot.toISOString())
      .attach('anhGPLX', VALID_PNG, { filename: 'gplx.png', contentType: 'image/png' });
    expect(realUpload.status).toBe(201);
    const filename = realUpload.body.data.AnhGPLX;
    expect(filename).toMatch(/^gplx-.*\.png$/);

    const ownerLogin = await login('0988111222');
    const otherCustomer = await login('0988222333');
    const coordLogin = await login('coord.hn@autolux.vn');
    const salesLogin = await login('sales.hn@autolux.vn');

    // Owner xem được (200)
    const ownerView = await request(app)
      .get(`/api/files/license/${filename}`)
      .set('Authorization', `Bearer ${ownerLogin.body.accessToken}`);
    expect(ownerView.status).toBe(200);

    // Coordinator xem được (200)
    const coordView = await request(app)
      .get(`/api/files/license/${filename}`)
      .set('Authorization', `Bearer ${coordLogin.body.accessToken}`);
    expect(coordView.status).toBe(200);

    // Khách hàng khác bị chặn (403)
    const otherView = await request(app)
      .get(`/api/files/license/${filename}`)
      .set('Authorization', `Bearer ${otherCustomer.body.accessToken}`);
    expect(otherView.status).toBe(403);

    // Sales bị chặn (403)
    const salesView = await request(app)
      .get(`/api/files/license/${filename}`)
      .set('Authorization', `Bearer ${salesLogin.body.accessToken}`);
    expect(salesView.status).toBe(403);

    // Dọn dẹp file upload tạm sau khi test
    const uploadedPath = path.join(PRIVATE_LICENSE_DIR, filename);
    if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);
  });

  it('Flow 3: Thu cũ đổi mới (Trade-in) — Kiểm tra cam kết đâm đụng/ngập nước & đủ 6 ảnh', async () => {
    // 1. Từ chối xe ngập nước thủy kích -> 400
    const floodRes = await request(app).post('/api/trade-ins').send({
      hoTen: 'Chủ Xe Ngập',
      soDienThoai: '0977111999',
      hangXeCu: 'Honda',
      dongXeCu: 'City RS',
      namSX: 2021,
      soKmODO: 35000,
      bienSo: '30H-999.00',
      tinhTrang: 'Đã từng ngập nước nhẹ',
      camKetKhongDamDung: true,
      camKetKhongNgapNuoc: false,
      anhXeUrls: ['a', 'b', 'c', 'd', 'e', 'f']
    });
    expect(floodRes.status).toBe(400);

    // 2. Thiếu 6 góc ảnh -> 400
    const fewImgs = await request(app).post('/api/trade-ins').send({
      hoTen: 'Chủ Xe Thiếu Ảnh',
      soDienThoai: '0977111998',
      hangXeCu: 'Honda',
      dongXeCu: 'City RS',
      namSX: 2021,
      soKmODO: 35000,
      bienSo: '30H-999.01',
      tinhTrang: 'Xe đẹp nguyên bản',
      camKetKhongDamDung: true,
      camKetKhongNgapNuoc: true,
      anhXeUrls: ['a', 'b', 'c']
    });
    expect(fewImgs.status).toBe(400);

    // 3. Hợp lệ đủ 6 ảnh + chọn lên đời GLC 300 (>2 tỷ -> trợ giá 30tr)
    const okRes = await request(app).post('/api/trade-ins').send({
      hoTen: 'Chủ Xe Chuẩn',
      soDienThoai: '0977111997',
      hangXeCu: 'Mazda',
      dongXeCu: 'CX-5 2.0',
      namSX: 2022,
      soKmODO: 28000,
      bienSo: '30K-123.45',
      tinhTrang: 'Xe 1 chủ bảo dưỡng hãng đầy đủ',
      camKetKhongDamDung: true,
      camKetKhongNgapNuoc: true,
      xeMuonDoi: 20,
      anhXeUrls: ['1', '2', '3', '4', '5', '6']
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.MucTroGia).toBe(30000000);
  });

  it('Flow 4: Admin kiểm tra validation Bảng giá (GiaKM >= GiaNiemYet), Nhập kho VIN & Cập nhật FeeConfig ảnh hưởng trực tiếp On-road', async () => {
    const admin = await login('admin@autolux.vn');
    const token = admin.body.accessToken;

    // 1. Thử cập nhật GiaKM >= GiaNiemYet hoặc giá âm -> phải bị chặn 400!
    const badPrice = await request(app)
      .patch('/api/admin/cars/1/pricing')
      .set('Authorization', `Bearer ${token}`)
      .send({ GiaNiemYet: 1000000000, GiaKM: 1200000000 });
    expect(badPrice.status).toBe(400);

    // 2. Nhập kho VIN trùng -> 409
    const dupVin = await request(app)
      .post('/api/admin/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({
        MaPhienBan: 1,
        MaMau: 1,
        MaShowroom: 1,
        SoKhungVIN: 'MR0B11HK2T0100001',
        SoMay: 'NEW-ENG-999'
      });
    expect(dupVin.status).toBe(409);

    // 3. Admin giảm 50% lệ phí trước bạ Hà Nội (12% -> 6%) -> kiểm tra /api/finance/on-road tự cập nhật ngay!
    const feeUpdate = await request(app)
      .put('/api/admin/fee-configs/1')
      .set('Authorization', `Bearer ${token}`)
      .send({ TyLeTruocBa: 0.06, TyLeTruocBaEV: 0, PhiBienSo: 20000000 });
    expect(feeUpdate.status).toBe(200);

    const onRoad = await request(app).post('/api/finance/on-road').send({
      maPhienBan: 1, // Camry 2.0Q = 1,220,000,000
      tinhThanh: 'Hà Nội'
    });
    expect(onRoad.status).toBe(200);
    expect(onRoad.body.data.breakdown.tyLeTruocBa).toBe(0.06);
    expect(onRoad.body.data.breakdown.thueTruocBa).toBe(Math.round(1220000000 * 0.06));
  });

  it('Flow 5: Hoàn cọc / Hủy đơn cọc phải tự động nhả số khung VIN về Sẵn sàng tại showroom', async () => {
    const acc = await login('ketoan.hn@autolux.vn');

    // Đơn cọc #1 đang khóa MaXeKho=4 (VIN MR0B22HK4T0100004 - Đã giữ chỗ trong 48h)
    const cancelRes = await request(app)
      .patch('/api/admin/deposits/1/status')
      .set('Authorization', `Bearer ${acc.body.accessToken}`)
      .send({ trangThai: 'Đã hoàn cọc/Hủy', ghiChu: 'Khách đổi sang phiên bản khác' });
    expect(cancelRes.status).toBe(200);

    const invRes = await request(app)
      .get('/api/admin/inventory?maPhienBan=2')
      .set('Authorization', `Bearer ${acc.body.accessToken}`);
    const releasedCar = invRes.body.data.find((i) => i.MaXeKho === 4);
    expect(releasedCar.TinhTrangXe).toBe('Sẵn sàng tại showroom');
    expect(releasedCar.HanGiuCho).toBeNull();
  });

  it('Flow 6: Showroom định vị GPS Haversine trả về đúng thứ tự gần nhất', async () => {
    // Tọa độ gần Quận 7 TP.HCM
    const res = await request(app).get('/api/showrooms?lat=10.73&lng=106.72');
    expect(res.status).toBe(200);
    expect(res.body.data[0].TinhThanh).toBe('TP. Hồ Chí Minh');
    expect(res.body.data[0].KhoangCachKm).toBeLessThan(2);
  });
});
