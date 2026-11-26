import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { resetMemoryStore } from '../src/repositories/store.js';

const app = createApp();

async function loginAs(identifier, password = 'AutoLux@2026') {
  const res = await request(app).post('/api/auth/login').send({ identifier, password });
  expect(res.status).toBe(200);
  return { token: res.body.accessToken, cookies: res.headers['set-cookie'], user: res.body.user };
}

describe('Guest UX, RBAC 6 vai trò, Chống trùng lịch lái thử, Bảo vệ GPLX & SEO', () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  it('Guest không cần đăng nhập vẫn xem xe, so sánh 3 xe, tính lăn bánh và đặt lái thử kèm chống trùng 90 phút', async () => {
    // 1. Xem danh mục & lọc xe điện
    const evRes = await request(app).get('/api/cars?fuel=Điện');
    expect(evRes.status).toBe(200);
    expect(evRes.body.data.length).toBeGreaterThanOrEqual(4);

    // 2. So sánh 3 phiên bản có đánh dấu khác biệt
    const cmpRes = await request(app).get('/api/cars/compare?ids=2,8,16');
    expect(cmpRes.status).toBe(200);
    expect(cmpRes.body.cars).toHaveLength(3);
    expect(cmpRes.body.rows.some((r) => r.isDifferent)).toBe(true);

    // 3. Đặt lịch lái thử lần 1 thành công
    const slotTime = new Date(Date.now() + 5 * 24 * 3600 * 1000);
    slotTime.setHours(10, 0, 0, 0);

    const td1 = await request(app).post('/api/test-drives').send({
      hoTen: 'Khách Guest A',
      soDienThoai: '0971112233',
      maPhienBan: 16,
      maShowroom: 1,
      hinhThuc: 'Tại Showroom',
      ngayGioHen: slotTime.toISOString()
    });
    expect(td1.status).toBe(201);
    expect(td1.body.data.MaHenQR).toMatch(/^AL-TD-/);

    // 4. Đặt lịch lái thử trùng khung 90 phút trên cùng xe/showroom -> 409 + gợi ý khung kế tiếp
    const td2 = await request(app).post('/api/test-drives').send({
      hoTen: 'Khách Guest B',
      soDienThoai: '0971112244',
      maPhienBan: 16,
      maShowroom: 1,
      hinhThuc: 'Tại Showroom',
      ngayGioHen: new Date(slotTime.getTime() + 30 * 60000).toISOString()
    });
    expect(td2.status).toBe(409);
    expect(td2.body.suggestedNextSlot).toBeTruthy();
  });

  it('phân quyền RBAC chặt chẽ giữa Sales, Coordinator, Accountant, Admin & bảo vệ ảnh GPLX', async () => {
    const admin = await loginAs('admin@autolux.vn');
    const sales = await loginAs('sales.hn@autolux.vn');
    const coord = await loginAs('coord.hn@autolux.vn');
    const accountant = await loginAs('ketoan.hn@autolux.vn');

    // Sales KHÔNG được duyệt xác nhận tiền cọc (403) và KHÔNG được sửa giá xe (403)
    const salesConfirmDeposit = await request(app)
      .patch('/api/admin/deposits/1/status')
      .set('Authorization', `Bearer ${sales.token}`)
      .send({ trangThai: 'Đã xác nhận tiền cọc' });
    expect(salesConfirmDeposit.status).toBe(403);

    const salesEditPrice = await request(app)
      .patch('/api/admin/cars/1/pricing')
      .set('Authorization', `Bearer ${sales.token}`)
      .send({ GiaNiemYet: 1200000000, GiaKM: 50000000 });
    expect(salesEditPrice.status).toBe(403);

    // Accountant ĐƯỢC duyệt xác nhận tiền cọc (200), nhưng KHÔNG được sửa giá xe (403)
    const accConfirmDeposit = await request(app)
      .patch('/api/admin/deposits/1/status')
      .set('Authorization', `Bearer ${accountant.token}`)
      .send({ trangThai: 'Đã xác nhận tiền cọc' });
    expect(accConfirmDeposit.status).toBe(200);
    expect(accConfirmDeposit.body.data.TrangThai).toBe('Đã xác nhận tiền cọc');

    const accEditPrice = await request(app)
      .patch('/api/admin/cars/1/pricing')
      .set('Authorization', `Bearer ${accountant.token}`)
      .send({ GiaNiemYet: 1200000000, GiaKM: 50000000 });
    expect(accEditPrice.status).toBe(403);

    // Coordinator ĐƯỢC thẩm định Thu cũ đổi mới (200)
    const coordAppraise = await request(app)
      .patch('/api/admin/trade-ins/2/appraise')
      .set('Authorization', `Bearer ${coord.token}`)
      .send({ giaDinhGia: 415000000, mucTroGia: 20000000, trangThai: 'Đã báo giá sơ bộ' });
    expect(coordAppraise.status).toBe(200);
    expect(coordAppraise.body.data.GiaDinhGia).toBe(415000000);

    // Admin ĐƯỢC sửa giá xe và xem AuditLog ghi nhận đầy đủ
    const adminEdit = await request(app)
      .patch('/api/admin/cars/1/pricing')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ GiaNiemYet: 1210000000, GiaKM: 35000000 });
    expect(adminEdit.status).toBe(200);

    const auditRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.some((l) => l.HanhDong === 'UPDATE_CAR_PRICE')).toBe(true);

    // Bảo vệ ảnh GPLX riêng tư: Guest -> 401, Sales -> 403
    const guestLicense = await request(app).get('/api/files/license/gplx-sample-01.jpg');
    expect(guestLicense.status).toBe(401);

    const salesLicense = await request(app)
      .get('/api/files/license/gplx-sample-01.jpg')
      .set('Authorization', `Bearer ${sales.token}`);
    expect(salesLicense.status).toBe(403);
  });

  it('cấp lại token qua Refresh Cookie và thu hồi khi Logout + trả về SEO sitemap.xml & Schema.org/Car', async () => {
    const { token, cookies } = await loginAs('admin@autolux.vn');

    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();

    const loggedOut = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', cookies);
    expect(loggedOut.status).toBe(200);

    // Sau logout, Refresh Token cũ bị từ chối
    const afterLogout = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    expect(afterLogout.status).toBe(401);

    // Kiểm tra SEO sitemap.xml và JSON-LD trên trang chi tiết xe
    const sitemap = await request(app).get('/sitemap.xml');
    expect(sitemap.status).toBe(200);
    expect(sitemap.text).toContain('toyota-camry-2-5-hev-top');

    const carDetail = await request(app).get('/api/cars/toyota-camry-2-5-hev-top');
    expect(carDetail.status).toBe(200);
    expect(carDetail.body.data.jsonLd['@type']).toBe('Car');
  });
});
