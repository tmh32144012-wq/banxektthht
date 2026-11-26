import { Router } from 'express';
import { z } from 'zod';
import {
  checkTestDriveConflict,
  confirmCarDepositIPN,
  createLeadRequest,
  createTestDriveBooking,
  createTradeInRequest,
  enqueueNotification,
  getDepositOrders,
  getTestDriveBookings,
  getTradeInRequests,
  initiateCarDepositSoftHold,
  upsertGuestCustomer
} from '../repositories/store.js';
import { optionalAuth, requireAuth, requireRoles } from '../middleware/auth.js';
import { guestFormLimiter } from '../middleware/rateLimiters.js';
import {
  PRIVATE_LICENSE_DIR,
  PUBLIC_TRADEIN_DIR,
  saveValidatedImage,
  uploadLicenseMemory,
  uploadTradeInMemory
} from '../middleware/upload.js';
import { signIPNPayload, verifyIPNSignature } from '../services/financeService.js';

const router = Router();

/* ============================================================================
   1. ĐĂNG KÝ LÁI THỬ TRỰC TUYẾN (FR07) — Guest không cần đăng nhập
   ============================================================================ */
router.get('/test-drives/check-slot', async (req, res, next) => {
  try {
    const { maShowroom, maPhienBan, ngayGioHen } = req.query;
    if (!maShowroom || !maPhienBan || !ngayGioHen) {
      return res.status(400).json({ error: 'Thiếu tham số maShowroom, maPhienBan hoặc ngayGioHen.' });
    }
    const result = await checkTestDriveConflict({ maShowroom, maPhienBan, ngayGioHen });
    return res.json({ data: result });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/test-drives',
  guestFormLimiter,
  optionalAuth,
  uploadLicenseMemory.single('anhGPLX'),
  async (req, res, next) => {
    try {
      const schema = z.object({
        hoTen: z.string().min(2, 'Vui lòng nhập họ tên'),
        soDienThoai: z.string().regex(/^0\d{9,10}$/, 'Số điện thoại Việt Nam không hợp lệ'),
        email: z.string().email().optional().or(z.literal('')),
        maPhienBan: z.coerce.number().int().positive(),
        maShowroom: z.coerce.number().int().positive(),
        hinhThuc: z.enum(['Tại Showroom', 'Tại nhà']),
        diaChiHen: z.string().optional(),
        ngayGioHen: z.string().min(8),
        ghiChu: z.string().optional(),
        dongYDuLieuCaNhan: z.union([z.boolean(), z.string()]).optional()
      });

      const data = schema.parse(req.body);
      if (data.hinhThuc === 'Tại nhà' && (!data.diaChiHen || data.diaChiHen.trim().length < 5)) {
        return res.status(400).json({ error: 'Vui lòng nhập địa chỉ cụ thể khi chọn lái thử tại nhà.' });
      }

      const conflict = await checkTestDriveConflict({
        maShowroom: data.maShowroom,
        maPhienBan: data.maPhienBan,
        ngayGioHen: data.ngayGioHen
      });

      if (conflict.isConflict) {
        return res.status(409).json({
          error: 'Khung giờ bạn chọn đã kín xe lái thử. Vui lòng chọn khung giờ kế tiếp.',
          suggestedNextSlot: conflict.suggestedNextSlot,
          conflict
        });
      }

      let savedLicenseName = null;
      if (req.file) {
        savedLicenseName = saveValidatedImage(req.file, PRIVATE_LICENSE_DIR, 'gplx');
      }

      const customer = await upsertGuestCustomer({
        hoTen: data.hoTen,
        soDienThoai: data.soDienThoai,
        email: data.email || null,
        diaChi: data.diaChiHen || null,
        xeQuanTam: data.maPhienBan,
        dongYDuLieuCaNhan: data.dongYDuLieuCaNhan !== 'false' && data.dongYDuLieuCaNhan !== false
      });

      const booking = await createTestDriveBooking({
        maKH: customer.MaKH,
        maPhienBan: data.maPhienBan,
        maShowroom: data.maShowroom,
        hinhThuc: data.hinhThuc,
        diaChiHen: data.diaChiHen || null,
        ngayGioHen: data.ngayGioHen,
        anhGPLX: savedLicenseName,
        maNV: req.user?.role === 'Sales' ? req.user.id : null,
        ghiChu: data.ghiChu || null
      });

      await enqueueNotification({
        kenh: 'SMS',
        nguoiNhan: data.soDienThoai,
        tieuDe: 'Xác nhận lịch hẹn lái thử MUCARDI',
        noiDung: `Mã hẹn ${booking.MaHenQR}. MUCARDI đã tiếp nhận lịch lái thử (${data.hinhThuc}) vào ${data.ngayGioHen}.`
      });

      return res.status(201).json({
        message: 'Đăng ký lái thử thành công.',
        data: booking
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
      if (err.message?.includes('magic bytes') || err.message?.includes('định dạng')) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    }
  }
);

router.get('/test-drives/my', requireAuth, requireRoles('Customer'), async (req, res, next) => {
  try {
    const data = await getTestDriveBookings({ maKH: req.user.id });
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

/* ============================================================================
   2. ĐẶT CỌC GIỮ XE TRỰC TUYẾN 2 BƯỚC (FR08 / NFR09)
   Bước 1: POST /deposits/initiate -> Soft Hold 15 phút bằng Pessimistic Lock
   Bước 2: POST /deposits/ipn      -> Verify HMAC-SHA512 -> Hard Hold 48h
   ============================================================================ */
router.post('/deposits/initiate', guestFormLimiter, optionalAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      hoTen: z.string().min(2),
      soDienThoai: z.string().regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ'),
      email: z.string().email().optional().or(z.literal('')),
      soCCCD: z.string().optional(),
      maPhienBan: z.coerce.number().int().positive(),
      maMau: z.coerce.number().int().positive(),
      maShowroom: z.coerce.number().int().positive(),
      soTienCoc: z.coerce.number().min(10000000, 'Tiền cọc tối thiểu 10 triệu VNĐ').max(20000000, 'Tiền cọc tối đa 20 triệu VNĐ'),
      phuongThucTT: z.enum(['VNPay', 'MoMo', 'VietQR', 'Thẻ ngân hàng']),
      ghiChu: z.string().optional()
    });

    const data = schema.parse(req.body);
    const idempotencyKey = req.headers['idempotency-key'] ? String(req.headers['idempotency-key']) : null;

    const customer = await upsertGuestCustomer({
      hoTen: data.hoTen,
      soDienThoai: data.soDienThoai,
      email: data.email || null,
      soCCCD: data.soCCCD || null,
      xeQuanTam: data.maPhienBan
    });

    const reserved = await initiateCarDepositSoftHold({
      maKH: customer.MaKH,
      maPhienBan: data.maPhienBan,
      maMau: data.maMau,
      maShowroom: data.maShowroom,
      soTienCoc: data.soTienCoc,
      phuongThucTT: data.phuongThucTT,
      idempotencyKey,
      maNVHoTro: req.user?.role === 'Sales' ? req.user.id : null,
      ghiChu: data.ghiChu || null
    });

    const demoSignature = signIPNPayload({
      maGiaoDich: reserved.MaGiaoDich,
      soTienCoc: data.soTienCoc,
      phuongThucTT: data.phuongThucTT,
      status: 'SUCCESS'
    });

    return res.status(201).json({
      message: 'Đã giữ chỗ tạm xe trong 15 phút. Vui lòng hoàn tất thanh toán đặt cọc.',
      data: reserved,
      paymentGateway: {
        provider: data.phuongThucTT,
        maGiaoDich: reserved.MaGiaoDich,
        soTienCoc: data.soTienCoc,
        expiresAt: reserved.HanGiuCho,
        demoConfirmPayload: {
          maGiaoDich: reserved.MaGiaoDich,
          soTienCoc: data.soTienCoc,
          phuongThucTT: data.phuongThucTT,
          status: 'SUCCESS',
          signature: demoSignature
        }
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    if (err.statusCode === 409 || err.message?.includes('không còn xe sẵn sàng')) {
      return res.status(409).json({ error: err.message });
    }
    return next(err);
  }
});

router.post('/deposits/ipn', async (req, res, next) => {
  try {
    const { maGiaoDich, soTienCoc, phuongThucTT, status = 'SUCCESS', signature } = req.body;
    if (!maGiaoDich || !soTienCoc || !phuongThucTT || !signature) {
      return res.status(400).json({ error: 'Thiếu dữ liệu Webhook IPN bắt buộc.' });
    }

    const valid = verifyIPNSignature({ maGiaoDich, soTienCoc, phuongThucTT, status }, signature);
    if (!valid) {
      return res.status(403).json({ error: 'Chữ ký HMAC-SHA512 của Webhook IPN không hợp lệ.' });
    }
    if (status !== 'SUCCESS') {
      return res.status(400).json({ error: 'Giao dịch thanh toán chưa thành công.' });
    }

    const confirmed = await confirmCarDepositIPN({ maGiaoDich, signature });
    return res.json({
      message: confirmed.AlreadyProcessed
        ? 'Giao dịch IPN đã được ghi nhận trước đó (Idempotent).'
        : 'Thanh toán đặt cọc thành công. Xe đã chuyển sang trạng thái Đã giữ chỗ trong 48h.',
      data: confirmed
    });
  } catch (err) {
    if (err.statusCode === 404) return res.status(404).json({ error: err.message });
    return next(err);
  }
});

router.get('/deposits/my', requireAuth, requireRoles('Customer'), async (req, res, next) => {
  try {
    const data = await getDepositOrders({ maKH: req.user.id });
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

/* ============================================================================
   3. THU CŨ ĐỔI MỚI — TRADE-IN (FR09 / TK-09C)
   ============================================================================ */
router.post(
  '/trade-ins',
  guestFormLimiter,
  optionalAuth,
  uploadTradeInMemory.array('anhXe', 6),
  async (req, res, next) => {
    try {
      const schema = z.object({
        hoTen: z.string().min(2),
        soDienThoai: z.string().regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ'),
        email: z.string().email().optional().or(z.literal('')),
        hangXeCu: z.string().min(2),
        dongXeCu: z.string().min(2),
        namSX: z.coerce.number().int().min(2000).max(2030),
        soKmODO: z.coerce.number().int().min(0),
        bienSo: z.string().min(5),
        chuSoHuu: z.enum(['Cá nhân', 'Công ty']).default('Cá nhân'),
        tinhTrang: z.string().min(5),
        camKetKhongDamDung: z.union([z.boolean(), z.string()]),
        camKetKhongNgapNuoc: z.union([z.boolean(), z.string()]),
        giaMongMuon: z.coerce.number().optional(),
        xeMuonDoi: z.coerce.number().int().optional()
      });

      const data = schema.parse(req.body);
      const noAccident = data.camKetKhongDamDung === true || data.camKetKhongDamDung === 'true';
      const noFlood = data.camKetKhongNgapNuoc === true || data.camKetKhongNgapNuoc === 'true';

      if (!noAccident || !noFlood) {
        return res.status(400).json({
          error: 'MUCARDI chỉ tiếp nhận xe cam kết không đâm đụng khung gầm và không ngập nước thủy kích.'
        });
      }

      let imageUrls = [];
      if (req.files && req.files.length > 0) {
        if (req.files.length < 6) {
          return res.status(400).json({ error: 'Vui lòng tải lên đủ 6 góc ảnh thẩm định xe cũ.' });
        }
        imageUrls = req.files.map((file, idx) => {
          const name = saveValidatedImage(file, PUBLIC_TRADEIN_DIR, `tradein-g${idx + 1}`);
          return `/uploads/tradein/${name}`;
        });
      } else if (Array.isArray(req.body.anhXeUrls) && req.body.anhXeUrls.length === 6) {
        imageUrls = req.body.anhXeUrls;
      } else {
        return res.status(400).json({ error: 'Vui lòng cung cấp đủ 6 góc ảnh (Đầu, Đuôi, 2 sườn, Khoang lái, Khoang máy, ODO).' });
      }

      const customer = await upsertGuestCustomer({
        hoTen: data.hoTen,
        soDienThoai: data.soDienThoai,
        email: data.email || null,
        xeQuanTam: data.xeMuonDoi || null
      });

      const created = await createTradeInRequest({
        maKH: customer.MaKH,
        hangXeCu: data.hangXeCu,
        dongXeCu: data.dongXeCu,
        namSX: data.namSX,
        soKmODO: data.soKmODO,
        bienSo: data.bienSo,
        chuSoHuu: data.chuSoHuu,
        tinhTrang: data.tinhTrang,
        camKetKhongDamDung: noAccident,
        camKetKhongNgapNuoc: noFlood,
        anhXe: imageUrls,
        giaMongMuon: data.giaMongMuon || null,
        xeMuonDoi: data.xeMuonDoi || null
      });

      await enqueueNotification({
        kenh: 'SMS',
        nguoiNhan: data.soDienThoai,
        tieuDe: 'Tiếp nhận hồ sơ Thu cũ đổi mới',
        noiDung: `MUCARDI đã nhận hồ sơ xe ${data.hangXeCu} ${data.dongXeCu} (${data.bienSo}). Chuyên viên thẩm định sẽ báo giá sơ bộ trong 60 phút.`
      });

      return res.status(201).json({
        message: 'Đã gửi hồ sơ thẩm định Thu cũ đổi mới thành công.',
        data: created
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
      if (err.message?.includes('magic bytes') || err.message?.includes('định dạng')) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    }
  }
);

router.get('/trade-ins/my', requireAuth, requireRoles('Customer'), async (req, res, next) => {
  try {
    const data = await getTradeInRequests({ maKH: req.user.id });
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

/* ============================================================================
   4. ĐĂNG KÝ NHẬN BÁO GIÁ & TƯ VẤN NHANH (FR10)
   ============================================================================ */
router.post('/leads', guestFormLimiter, async (req, res, next) => {
  try {
    const schema = z.object({
      hoTen: z.string().min(2),
      soDienThoai: z.string().regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ'),
      email: z.string().email().optional().or(z.literal('')),
      tinhThanh: z.string().default('Hà Nội'),
      maPhienBan: z.coerce.number().int().optional(),
      nguonLead: z.string().default('Form Báo Giá'),
      noiDungYeuCau: z.string().optional()
    });

    const data = schema.parse(req.body);
    const customer = await upsertGuestCustomer({
      hoTen: data.hoTen,
      soDienThoai: data.soDienThoai,
      email: data.email || null,
      diaChi: data.tinhThanh,
      xeQuanTam: data.maPhienBan || null
    });

    const lead = await createLeadRequest({
      maKH: customer.MaKH,
      maPhienBan: data.maPhienBan,
      tinhThanh: data.tinhThanh,
      nguonLead: data.nguonLead,
      noiDungYeuCau: data.noiDungYeuCau
    });

    return res.status(201).json({
      message: 'MUCARDI đã tiếp nhận yêu cầu và phân bổ chuyên viên tư vấn khu vực của bạn.',
      data: lead
    });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    return next(err);
  }
});

export default router;
