import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { resetMemoryStore } from '../src/repositories/store.js';

const app = createApp();

describe('FR08 & NFR09 — Pessimistic Locking Đặt cọc 2 bước & Idempotent IPN', () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  it('bắn 10 request đặt cọc đồng thời vào 1 chiếc xe duy nhất trong kho -> CHỈ 1 thành công, 9 bị chặn 409', async () => {
    // Trong seed data: MaPhienBan=1 (Camry 2.0Q), MaMau=1 (Trắng Ngọc Trai), MaShowroom=1 (Tây Hồ) chỉ có ĐÚNG 1 xe (VIN MR0B11HK2T0100001)
    const calls = Array.from({ length: 10 }, (_, idx) =>
      request(app)
        .post('/api/deposits/initiate')
        .send({
          hoTen: `Khách đặt cọc ${idx + 1}`,
          soDienThoai: `09810000${String(idx).padStart(2, '0')}`,
          maPhienBan: 1,
          maMau: 1,
          maShowroom: 1,
          soTienCoc: 15000000,
          phuongThucTT: 'VNPay'
        })
    );

    const results = await Promise.all(calls);
    const successes = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(9);

    const winner = successes[0].body;
    expect(winner.data.SoKhungVIN).toBe('MR0B11HK2T0100001');
    expect(winner.data.TinhTrangXe).toBe('Đang chờ thanh toán');

    // Bước 2: Thử gửi IPN sai chữ ký -> bị từ chối 403
    const badIpn = await request(app)
      .post('/api/deposits/ipn')
      .send({
        ...winner.paymentGateway.demoConfirmPayload,
        signature: 'tampered-signature'
      });
    expect(badIpn.status).toBe(403);

    // Gửi IPN đúng chữ ký HMAC -> chuyển sang Đã giữ chỗ trong 48h
    const goodIpn = await request(app)
      .post('/api/deposits/ipn')
      .send(winner.paymentGateway.demoConfirmPayload);
    expect(goodIpn.status).toBe(200);
    expect(goodIpn.body.data.TrangThai).toBe('Đã thanh toán cọc');
    expect(goodIpn.body.data.TinhTrangXe).toBe('Đã giữ chỗ trong 48h');
    expect(goodIpn.body.data.AlreadyProcessed).toBe(false);

    // Gửi lại đúng IPN đó lần 2 -> Idempotent (không lỗi, không trừ trùng)
    const replayIpn = await request(app)
      .post('/api/deposits/ipn')
      .send(winner.paymentGateway.demoConfirmPayload);
    expect(replayIpn.status).toBe(200);
    expect(replayIpn.body.data.AlreadyProcessed).toBe(true);
  });

  it('hỗ trợ Idempotency-Key khi client retry khởi tạo đơn cọc', async () => {
    const body = {
      hoTen: 'Nguyễn Minh Retry',
      soDienThoai: '0989555666',
      maPhienBan: 1,
      maMau: 1,
      maShowroom: 1,
      soTienCoc: 20000000,
      phuongThucTT: 'VietQR'
    };

    const first = await request(app)
      .post('/api/deposits/initiate')
      .set('Idempotency-Key', 'idem-client-001')
      .send(body);
    const second = await request(app)
      .post('/api/deposits/initiate')
      .set('Idempotency-Key', 'idem-client-001')
      .send(body);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body.data.MaDonCoc).toBe(first.body.data.MaDonCoc);
    expect(second.body.data.ReplayedIdempotent).toBe(true);
  });
});
