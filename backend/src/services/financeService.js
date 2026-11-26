import crypto from 'crypto';
import { env } from '../config/env.js';

/**
 * Công cụ Dự toán Chi phí Lăn bánh chuẩn Việt Nam (FR05 / TK-09A)
 * - Giá niêm yết (G_xe): CarVariant.GiaNiemYet
 * - Thuế trước bạ: HN/HCM = 12%, Tỉnh khác = 10%, Xe điện (Điện) = 0%
 * - Phí biển số: HN/HCM = 20.000.000, KV II = 1.000.000, KV III = 200.000
 * - Phí đăng kiểm: 90.000 VNĐ
 * - Phí sử dụng đường bộ 12 tháng: 1.560.000 (cá nhân) / 2.160.000 (doanh nghiệp)
 * - Bảo hiểm TNDS bắt buộc: 480.700 (dưới 6 chỗ) / 873.400 (7-8 chỗ)
 * - Bảo hiểm vật chất tự nguyện (tuỳ chọn): 1.3% * G_xe
 * - Khuyến mãi: Trừ trực tiếp CarVariant.GiaKM
 */
export function calculateOnRoadPrice({
  giaNiemYet,
  giaKM = 0,
  nhienLieu = 'Xăng',
  soCho = 5,
  feeConfig,
  customerType = 'personal', // 'personal' | 'corporate'
  includePhysicalInsurance = false
}) {
  const basePrice = Math.round(Number(giaNiemYet) || 0);
  const discount = Math.round(Number(giaKM) || 0);

  const isEV = String(nhienLieu).toLowerCase() === 'điện';
  const registrationRate = isEV
    ? Number(feeConfig?.TyLeTruocBaEV ?? 0)
    : Number(feeConfig?.TyLeTruocBa ?? 0.1);

  const registrationTax = Math.round(basePrice * registrationRate);
  const licensePlateFee = Math.round(Number(feeConfig?.PhiBienSo ?? 1000000));
  const inspectionFee = Math.round(Number(feeConfig?.PhiDangKiem ?? 90000));
  const roadMaintenanceFee = Math.round(
    customerType === 'corporate'
      ? Number(feeConfig?.PhiDuongBoDN ?? 2160000)
      : Number(feeConfig?.PhiDuongBoCaNhan ?? 1560000)
  );
  const civilLiabilityInsurance = Math.round(
    Number(soCho) < 6
      ? Number(feeConfig?.BHTNDS_Duoi6Cho ?? 480700)
      : Number(feeConfig?.BHTNDS_7Den8Cho ?? 873400)
  );
  const physicalInsuranceRate = Number(feeConfig?.TyLeBHVatChat ?? 0.013);
  const physicalInsurance = includePhysicalInsurance
    ? Math.round(basePrice * physicalInsuranceRate)
    : 0;

  const totalFees =
    registrationTax +
    licensePlateFee +
    inspectionFee +
    roadMaintenanceFee +
    civilLiabilityInsurance +
    physicalInsurance;

  const totalOnRoad = Math.max(0, basePrice + totalFees - discount);

  return {
    tinhThanh: feeConfig?.TinhThanh || 'Hà Nội',
    khuVucBienSo: feeConfig?.KhuVucBienSo ?? 1,
    customerType,
    isEV,
    soCho: Number(soCho),
    breakdown: {
      giaNiemYet: basePrice,
      tyLeTruocBa: registrationRate,
      thueTruocBa: registrationTax,
      phiBienSo: licensePlateFee,
      phiDangKiem: inspectionFee,
      phiDuongBo: roadMaintenanceFee,
      baoHiemTNDS: civilLiabilityInsurance,
      baoHiemVatChat: physicalInsurance,
      khuyenMai: discount
    },
    tongPhiRaBien: totalFees,
    tongChiPhiLanBanh: totalOnRoad
  };
}

/**
 * Công cụ Ước tính Vay mua xe Trả góp theo Dư nợ giảm dần (FR06 / TK-09B)
 * - Trả trước: 15% - 80% (mặc định 20%)
 * - Thời hạn vay: 1 - 8 năm (12 - 96 tháng, mặc định 5 năm)
 * - Lãi suất năm đầu (tháng 1..12): ưu đãi (mặc định 7.5%/năm)
 * - Lãi suất từ tháng 13 trở đi: thả nổi (mặc định 10.5%/năm)
 * - Phương thức: Gốc đều hàng tháng, lãi tính trên dư nợ thực tế đầu kỳ:
 *     Gốc hàng tháng = Tổng tiền vay / Tổng số tháng
 *     Lãi tháng i = Dư nợ còn lại tháng (i-1) * (Lãi suất năm / 12)
 */
export function calculateInstallmentPlan({
  carPrice,
  downPaymentPercent = 20,
  termYears = 5,
  promoRateYear1 = 7.5,
  floatingRateAfterYear1 = 10.5,
  bankName = 'Techcombank'
}) {
  const price = Math.round(Number(carPrice));
  const downPct = Math.min(80, Math.max(15, Number(downPaymentPercent)));
  const years = Math.min(8, Math.max(1, Math.round(Number(termYears))));
  const totalMonths = years * 12;

  const downPaymentAmount = Math.round((price * downPct) / 100);
  const loanAmount = Math.max(0, price - downPaymentAmount);

  const baseMonthlyPrincipal = Math.floor(loanAmount / totalMonths);
  let remainingBalance = loanAmount;
  let totalInterest = 0;
  let totalPrincipalPaid = 0;

  const schedule = [];

  for (let month = 1; month <= totalMonths; month += 1) {
    const annualRate = month <= 12 ? Number(promoRateYear1) : Number(floatingRateAfterYear1);
    const monthlyRate = annualRate / 100 / 12;

    const openingBalance = remainingBalance;
    const principalPayment =
      month === totalMonths ? remainingBalance : baseMonthlyPrincipal;
    const interestPayment = Math.round(openingBalance * monthlyRate);
    const totalPayment = principalPayment + interestPayment;

    remainingBalance = Math.max(0, openingBalance - principalPayment);
    totalPrincipalPaid += principalPayment;
    totalInterest += interestPayment;

    schedule.push({
      thang: month,
      nam: Math.ceil(month / 12),
      laiSuatApDung: annualRate,
      duNoDauKy: openingBalance,
      tienGoc: principalPayment,
      tienLai: interestPayment,
      tongTraHangThang: totalPayment,
      duNoCuoiKy: remainingBalance
    });
  }

  return {
    bankName,
    giaXe: price,
    tyLeTraTruoc: downPct,
    soTienTraTruoc: downPaymentAmount,
    soTienVay: loanAmount,
    thoiHanNam: years,
    tongSoThang: totalMonths,
    laiSuatNamDau: Number(promoRateYear1),
    laiSuatThaNoi: Number(floatingRateAfterYear1),
    traThangDau: schedule[0]?.tongTraHangThang || 0,
    traThangCaoNhat: schedule.reduce((m, r) => Math.max(m, r.tongTraHangThang), 0),
    traThangCuoi: schedule[schedule.length - 1]?.tongTraHangThang || 0,
    tongTienGoc: totalPrincipalPaid,
    tongTienLai: totalInterest,
    tongTienPhaiTra: downPaymentAmount + totalPrincipalPaid + totalInterest,
    tongGocVaLaiVay: totalPrincipalPaid + totalInterest,
    lichTraNo: schedule
  };
}

/**
 * Tạo và kiểm tra chữ ký HMAC-SHA512 cho Webhook IPN (VNPay / MoMo / VietQR)
 */
export function signIPNPayload({ maGiaoDich, soTienCoc, phuongThucTT, status = 'SUCCESS' }) {
  const canonical = `${maGiaoDich}|${Math.round(Number(soTienCoc))}|${phuongThucTT}|${status}`;
  return crypto
    .createHmac('sha512', env.paymentIpnSecret)
    .update(canonical)
    .digest('hex');
}

export function verifyIPNSignature(payload, signature) {
  if (!signature || typeof signature !== 'string') return false;
  const expected = signIPNPayload(payload);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
