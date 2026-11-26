import { Router } from 'express';
import {
  getBankLoanPackages,
  getCarDetail,
  getFeeConfigByProvince
} from '../repositories/store.js';
import {
  calculateInstallmentPlan,
  calculateOnRoadPrice
} from '../services/financeService.js';

const router = Router();

// FR05: Dự toán chi phí lăn bánh theo tỉnh thành (Guest dùng tự do)
router.post('/on-road', async (req, res, next) => {
  try {
    const {
      maPhienBan,
      tinhThanh = 'Hà Nội',
      customerType = 'personal',
      includePhysicalInsurance = false
    } = req.body;

    const car = await getCarDetail(maPhienBan);
    if (!car) {
      return res.status(404).json({ error: 'Không tìm thấy phiên bản xe để tính chi phí lăn bánh.' });
    }
    const feeConfig = await getFeeConfigByProvince(tinhThanh);

    const result = calculateOnRoadPrice({
      giaNiemYet: car.GiaNiemYet,
      giaKM: car.GiaKM,
      nhienLieu: car.NhienLieu,
      soCho: car.SoCho,
      feeConfig,
      customerType,
      includePhysicalInsurance: Boolean(includePhysicalInsurance)
    });

    return res.json({
      car: {
        MaPhienBan: car.MaPhienBan,
        TenHang: car.TenHang,
        TenDongXe: car.TenDongXe,
        TenPhienBan: car.TenPhienBan,
        NhienLieu: car.NhienLieu,
        SoCho: car.SoCho
      },
      data: result
    });
  } catch (err) {
    return next(err);
  }
});

// FR06: Ước tính vay mua xe trả góp theo dư nợ giảm dần (Guest dùng tự do)
router.post('/installment', async (req, res, next) => {
  try {
    const {
      maPhienBan,
      carPrice,
      downPaymentPercent = 20,
      termYears = 5,
      maGoiVay,
      promoRateYear1,
      floatingRateAfterYear1
    } = req.body;

    let resolvedPrice = Number(carPrice);
    if (!resolvedPrice && maPhienBan) {
      const car = await getCarDetail(maPhienBan);
      if (!car) return res.status(404).json({ error: 'Không tìm thấy phiên bản xe.' });
      resolvedPrice = car.GiaSauKM;
    }
    if (!resolvedPrice || resolvedPrice <= 0) {
      return res.status(400).json({ error: 'Giá xe không hợp lệ.' });
    }

    const banks = await getBankLoanPackages();
    const selectedBank = maGoiVay
      ? banks.find((b) => b.MaGoiVay === Number(maGoiVay))
      : banks.find((b) => b.TenNganHang === 'Techcombank') || banks[0];

    const result = calculateInstallmentPlan({
      carPrice: resolvedPrice,
      downPaymentPercent,
      termYears,
      promoRateYear1: promoRateYear1 ?? selectedBank?.LaiSuatNamDau ?? 7.5,
      floatingRateAfterYear1: floatingRateAfterYear1 ?? selectedBank?.LaiSuatThaNoi ?? 10.5,
      bankName: selectedBank?.TenNganHang || 'Techcombank'
    });

    return res.json({ data: result });
  } catch (err) {
    return next(err);
  }
});

export default router;
