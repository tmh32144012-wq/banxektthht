import { describe, expect, it } from 'vitest';
import {
  calculateInstallmentPlan,
  calculateOnRoadPrice,
  signIPNPayload,
  verifyIPNSignature
} from '../src/services/financeService.js';

describe('FR05 — Thuật toán Dự toán Chi phí Lăn bánh Việt Nam', () => {
  const hnFee = {
    TinhThanh: 'Hà Nội',
    KhuVucBienSo: 1,
    TyLeTruocBa: 0.12,
    TyLeTruocBaEV: 0,
    PhiBienSo: 20000000,
    PhiDangKiem: 90000,
    PhiDuongBoCaNhan: 1560000,
    PhiDuongBoDN: 2160000,
    BHTNDS_Duoi6Cho: 480700,
    BHTNDS_7Den8Cho: 873400,
    TyLeBHVatChat: 0.013
  };

  const kv3Fee = { ...hnFee, TinhThanh: 'Tỉnh khác (KV III)', KhuVucBienSo: 3, TyLeTruocBa: 0.10, PhiBienSo: 200000 };

  it('tính chuẩn xe xăng 5 chỗ tại Hà Nội (cá nhân, có BH vật chất, trừ GiaKM)', () => {
    const res = calculateOnRoadPrice({
      giaNiemYet: 1000000000,
      giaKM: 30000000,
      nhienLieu: 'Xăng',
      soCho: 5,
      feeConfig: hnFee,
      customerType: 'personal',
      includePhysicalInsurance: true
    });

    expect(res.breakdown.thueTruocBa).toBe(120000000);
    expect(res.breakdown.phiBienSo).toBe(20000000);
    expect(res.breakdown.phiDangKiem).toBe(90000);
    expect(res.breakdown.phiDuongBo).toBe(1560000);
    expect(res.breakdown.baoHiemTNDS).toBe(480700);
    expect(res.breakdown.baoHiemVatChat).toBe(13000000);
    expect(res.breakdown.khuyenMai).toBe(30000000);
    // 1,000,000,000 + 155,130,700 - 30,000,000 = 1,125,130,700
    expect(res.tongChiPhiLanBanh).toBe(1125130700);
  });

  it('miễn 100% lệ phí trước bạ cho xe điện (EV) và áp đúng phí 7 chỗ + doanh nghiệp ở KV III', () => {
    const res = calculateOnRoadPrice({
      giaNiemYet: 1500000000,
      giaKM: 60000000,
      nhienLieu: 'Điện',
      soCho: 7,
      feeConfig: kv3Fee,
      customerType: 'corporate',
      includePhysicalInsurance: false
    });

    expect(res.isEV).toBe(true);
    expect(res.breakdown.thueTruocBa).toBe(0);
    expect(res.breakdown.phiBienSo).toBe(200000);
    expect(res.breakdown.phiDuongBo).toBe(2160000);
    expect(res.breakdown.baoHiemTNDS).toBe(873400);
    expect(res.breakdown.baoHiemVatChat).toBe(0);
    // 1,500,000,000 + (0 + 200,000 + 90,000 + 2,160,000 + 873,400) - 60,000,000
    expect(res.tongChiPhiLanBanh).toBe(1443323400);
  });
});

describe('FR06 — Thuật toán Vay Trả góp theo Dư nợ giảm dần', () => {
  it('tính chuẩn gốc đều hàng tháng, năm đầu 7.5% và từ tháng 13 thả nổi 10.5%, dư nợ cuối kỳ = 0', () => {
    const plan = calculateInstallmentPlan({
      carPrice: 1000000000,
      downPaymentPercent: 20,
      termYears: 5,
      promoRateYear1: 7.5,
      floatingRateAfterYear1: 10.5
    });

    expect(plan.soTienTraTruoc).toBe(200000000);
    expect(plan.soTienVay).toBe(800000000);
    expect(plan.tongSoThang).toBe(60);
    expect(plan.lichTraNo).toHaveLength(60);

    // Tháng 1: gốc = floor(800tr / 60) = 13,333,333; lãi = round(800tr * 7.5% / 12) = 5,000,000
    expect(plan.lichTraNo[0].laiSuatApDung).toBe(7.5);
    expect(plan.lichTraNo[0].tienGoc).toBe(13333333);
    expect(plan.lichTraNo[0].tienLai).toBe(5000000);

    // Tháng 13 chuyển sang lãi thả nổi 10.5%
    expect(plan.lichTraNo[11].laiSuatApDung).toBe(7.5);
    expect(plan.lichTraNo[12].laiSuatApDung).toBe(10.5);

    // Dư nợ cuối tháng 60 = 0 và tổng gốc đã trả = đúng 800,000,000
    expect(plan.lichTraNo[59].duNoCuoiKy).toBe(0);
    expect(plan.tongTienGoc).toBe(800000000);
    expect(plan.tongTienPhaiTra).toBe(plan.soTienTraTruoc + plan.tongTienGoc + plan.tongTienLai);
  });
});

describe('HMAC-SHA512 IPN Webhook Signature', () => {
  it('xác thực chữ ký hợp lệ và từ chối payload bị sửa đổi', () => {
    const payload = { maGiaoDich: 'VNP999', soTienCoc: 15000000, phuongThucTT: 'VNPay', status: 'SUCCESS' };
    const sig = signIPNPayload(payload);
    expect(verifyIPNSignature(payload, sig)).toBe(true);
    expect(verifyIPNSignature({ ...payload, soTienCoc: 10000000 }, sig)).toBe(false);
  });
});
