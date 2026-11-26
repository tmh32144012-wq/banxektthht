import { Router } from 'express';
import {
  getBankLoanPackages,
  getBrands,
  getCarDetail,
  getCars,
  getFeeConfigs,
  getNewsArticles,
  getShowrooms
} from '../repositories/store.js';

const router = Router();

router.get('/brands', async (_req, res, next) => {
  try {
    return res.json({ data: await getBrands() });
  } catch (err) {
    return next(err);
  }
});

router.get('/showrooms', async (req, res, next) => {
  try {
    const data = await getShowrooms({ lat: req.query.lat, lng: req.query.lng });
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

router.get('/cars', async (req, res, next) => {
  try {
    const cars = await getCars({
      brand: req.query.brand,
      segment: req.query.segment,
      fuel: req.query.fuel,
      transmission: req.query.transmission,
      seats: req.query.seats,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      condition: req.query.condition,
      q: req.query.q
    });
    return res.json({ total: cars.length, data: cars });
  } catch (err) {
    return next(err);
  }
});

// So sánh 2 - 4 phiên bản song song (FR04)
router.get('/cars/compare', async (req, res, next) => {
  try {
    const rawIds = String(req.query.ids || '')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    const uniqueIds = [...new Set(rawIds)].slice(0, 4);
    if (uniqueIds.length < 2) {
      return res.status(400).json({ error: 'Vui lòng chọn từ 2 đến 4 phiên bản xe để so sánh.' });
    }

    const allCars = await getCars();
    const selected = uniqueIds
      .map((id) => allCars.find((c) => c.MaPhienBan === id))
      .filter(Boolean);

    if (selected.length < 2) {
      return res.status(404).json({ error: 'Không tìm đủ phiên bản xe hợp lệ để so sánh.' });
    }

    const specKeys = [
      { key: 'GiaNiemYet', label: 'Giá niêm yết', getter: (c) => c.GiaNiemYet },
      { key: 'GiaKM', label: 'Ưu đãi khuyến mãi', getter: (c) => c.GiaKM },
      { key: 'GiaSauKM', label: 'Giá sau khuyến mãi', getter: (c) => c.GiaSauKM },
      { key: 'PhanKhuc', label: 'Phân khúc', getter: (c) => c.PhanKhuc },
      { key: 'SoCho', label: 'Số chỗ ngồi', getter: (c) => `${c.SoCho} chỗ` },
      { key: 'NhienLieu', label: 'Nhiên liệu', getter: (c) => c.NhienLieu },
      { key: 'HopSo', label: 'Hộp số', getter: (c) => c.HopSo },
      { key: 'KichThuoc', label: 'Kích thước (D x R x C)', getter: (c) => c.ThongSo?.KichThuoc || '—' },
      { key: 'ChieuDaiCoSo', label: 'Chiều dài cơ sở', getter: (c) => c.ThongSo?.ChieuDaiCoSo || '—' },
      { key: 'KhoangSangGam', label: 'Khoảng sáng gầm', getter: (c) => c.ThongSo?.KhoangSangGam || '—' },
      { key: 'DongCo', label: 'Động cơ', getter: (c) => c.ThongSo?.DongCo || '—' },
      { key: 'CongSuat', label: 'Công suất cực đại', getter: (c) => c.ThongSo?.CongSuat || '—' },
      { key: 'MomenXoan', label: 'Mô-men xoắn cực đại', getter: (c) => c.ThongSo?.MomenXoan || '—' },
      { key: 'TieuHaoNhienLieu', label: 'Mức tiêu thụ / Phạm vi', getter: (c) => c.ThongSo?.TieuHaoNhienLieu || '—' },
      { key: 'AnToanADAS', label: 'An toàn & ADAS', getter: (c) => c.ThongSo?.AnToanADAS || '—' },
      { key: 'TienNghi', label: 'Tiện nghi nổi bật', getter: (c) => c.ThongSo?.TienNghi || '—' }
    ];

    const rows = specKeys.map((row) => {
      const values = selected.map((c) => row.getter(c));
      const isDifferent = new Set(values.map((v) => String(v))).size > 1;
      return {
        key: row.key,
        label: row.label,
        values,
        isDifferent
      };
    });

    return res.json({ cars: selected, rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/cars/:idOrSlug', async (req, res, next) => {
  try {
    const car = await getCarDetail(req.params.idOrSlug, { incrementViews: true });
    if (!car) return res.status(404).json({ error: 'Không tìm thấy phiên bản xe.' });
    return res.json({ data: car });
  } catch (err) {
    return next(err);
  }
});

router.get('/fee-configs', async (_req, res, next) => {
  try {
    return res.json({ data: await getFeeConfigs() });
  } catch (err) {
    return next(err);
  }
});

router.get('/bank-packages', async (_req, res, next) => {
  try {
    return res.json({ data: await getBankLoanPackages() });
  } catch (err) {
    return next(err);
  }
});

router.get('/news', async (_req, res, next) => {
  try {
    return res.json({ data: await getNewsArticles() });
  } catch (err) {
    return next(err);
  }
});

export default router;
