import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  createRegisteredCustomer,
  enqueueNotification,
  findCustomerById,
  findCustomerByPhoneOrEmail,
  findStaffByEmail,
  findStaffById,
  getOtpStore,
  saveRefreshTokenHash,
  toggleCustomerFavorite
} from '../repositories/store.js';
import {
  requireAuth,
  requireRoles,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from '../middleware/auth.js';
import { authLimiter, guestFormLimiter } from '../middleware/rateLimiters.js';

const router = Router();

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.nodeEnv === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000
};

function sanitizeUser(user, userType) {
  if (userType === 'staff') {
    return {
      id: user.MaNV,
      userType: 'staff',
      name: user.HoTen,
      email: user.Email,
      phone: user.SoDienThoai,
      role: user.VaiTro,
      title: user.ChucVu,
      showroomId: user.MaShowroom
    };
  }
  const favs = Array.isArray(user.XeYeuThich)
    ? user.XeYeuThich
    : JSON.parse(user.XeYeuThich || '[]');
  return {
    id: user.MaKH,
    userType: 'customer',
    name: user.HoTen,
    email: user.Email,
    phone: user.SoDienThoai,
    address: user.DiaChi,
    role: 'Customer',
    favorites: favs
  };
}

// 1. Đăng ký tài khoản Khách hàng
const registerSchema = z.object({
  hoTen: z.string().min(2),
  soDienThoai: z.string().regex(/^0\d{9,10}$/, 'Số điện thoại Việt Nam không hợp lệ'),
  email: z.string().email().optional().or(z.literal('')),
  matKhau: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
  diaChi: z.string().optional()
});

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const hash = await bcrypt.hash(data.matKhau, 10);
    const customer = await createRegisteredCustomer({
      hoTen: data.hoTen,
      soDienThoai: data.soDienThoai,
      email: data.email || null,
      diaChi: data.diaChi || null,
      matKhauHash: hash
    });

    const user = sanitizeUser(customer, 'customer');
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken({ id: user.id, userType: 'customer', role: 'Customer' });
    await saveRefreshTokenHash({
      userType: 'customer',
      id: user.id,
      hash: await bcrypt.hash(refreshToken, 8)
    });

    res.cookie('mc_refresh', refreshToken, REFRESH_COOKIE_OPTIONS);
    return res.status(201).json({ accessToken, user });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    if (err.message?.includes('đã có tài khoản')) return res.status(409).json({ error: err.message });
    return next(err);
  }
});

// 2. Đăng nhập chung cho Khách hàng (SĐT/Email) & Nhân sự Showroom (Email)
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Vui lòng nhập SĐT/Email và mật khẩu.' });
    }

    // Kiểm tra Staff trước (email nội bộ @mucardi.vn)
    const staff = await findStaffByEmail(identifier);
    if (staff) {
      if (!staff.TrangThaiHoatDong) {
        return res.status(403).json({ error: 'Tài khoản nhân sự đã bị tạm khóa.' });
      }
      const ok = await bcrypt.compare(password, staff.MatKhauHash);
      if (!ok) return res.status(401).json({ error: 'Thông tin đăng nhập không chính xác.' });

      const user = sanitizeUser(staff, 'staff');
      const accessToken = signAccessToken(user);
      const refreshToken = signRefreshToken({ id: user.id, userType: 'staff', role: user.role });
      await saveRefreshTokenHash({
        userType: 'staff',
        id: user.id,
        hash: await bcrypt.hash(refreshToken, 8)
      });
      res.cookie('mc_refresh', refreshToken, REFRESH_COOKIE_OPTIONS);
      return res.json({ accessToken, user });
    }

    // Kiểm tra Customer
    const customer = await findCustomerByPhoneOrEmail(identifier);
    if (!customer || !customer.MatKhauHash) {
      return res.status(401).json({ error: 'Thông tin đăng nhập không chính xác.' });
    }
    const ok = await bcrypt.compare(password, customer.MatKhauHash);
    if (!ok) return res.status(401).json({ error: 'Thông tin đăng nhập không chính xác.' });

    const user = sanitizeUser(customer, 'customer');
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken({ id: user.id, userType: 'customer', role: 'Customer' });
    await saveRefreshTokenHash({
      userType: 'customer',
      id: user.id,
      hash: await bcrypt.hash(refreshToken, 8)
    });
    res.cookie('mc_refresh', refreshToken, REFRESH_COOKIE_OPTIONS);
    return res.json({ accessToken, user });
  } catch (err) {
    return next(err);
  }
});

// 3. Cấp lại Access Token từ HttpOnly Refresh Cookie (kiểm tra trạng thái hoạt động & hash)
router.post('/refresh', async (req, res) => {
  const token = req.cookies?.mc_refresh;
  if (!token) return res.status(401).json({ error: 'Không tìm thấy Refresh Token.' });

  try {
    const decoded = verifyRefreshToken(token);
    const record =
      decoded.userType === 'staff'
        ? await findStaffById(decoded.id)
        : await findCustomerById(decoded.id);

    if (!record || !record.RefreshTokenHash) {
      return res.status(401).json({ error: 'Phiên đăng nhập đã bị thu hồi.' });
    }
    if (decoded.userType === 'staff' && !record.TrangThaiHoatDong) {
      return res.status(403).json({ error: 'Tài khoản nhân sự đã ngừng hoạt động.' });
    }

    const matches = await bcrypt.compare(token, record.RefreshTokenHash);
    if (!matches) return res.status(401).json({ error: 'Refresh Token không khớp.' });

    const user = sanitizeUser(record, decoded.userType);
    const accessToken = signAccessToken(user);
    return res.json({ accessToken, user });
  } catch {
    return res.status(401).json({ error: 'Refresh Token hết hạn hoặc không hợp lệ.' });
  }
});

// 4. Đăng xuất & thu hồi Refresh Token
router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    await saveRefreshTokenHash({
      userType: req.user.userType,
      id: req.user.id,
      hash: null
    });
    res.clearCookie('mc_refresh');
    return res.json({ message: 'Đăng xuất thành công.' });
  } catch (err) {
    return next(err);
  }
});

// 5. Yêu cầu & xác thực OTP cho Khách vãng lai (FR01 / chống spam)
router.post('/otp/request', guestFormLimiter, async (req, res, next) => {
  try {
    const phone = String(req.body.soDienThoai || '').trim();
    if (!/^0\d{9,10}$/.test(phone)) {
      return res.status(400).json({ error: 'Số điện thoại không đúng định dạng Việt Nam.' });
    }
    const store = getOtpStore();
    const existing = store.get(phone);
    if (existing && existing.attempts >= 3 && existing.expiresAt > Date.now()) {
      return res.status(429).json({ error: 'Bạn đã yêu cầu OTP quá 3 lần. Vui lòng thử lại sau ít phút.' });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    store.set(phone, {
      code,
      expiresAt: Date.now() + 3 * 60 * 1000,
      attempts: (existing?.attempts || 0) + 1
    });

    await enqueueNotification({
      kenh: 'SMS',
      nguoiNhan: phone,
      tieuDe: 'Mã OTP MUCARDI',
      noiDung: `Ma xac thuc MUCARDI cua quy khach la ${code}. Co hieu luc trong 3 phut.`
    });

    return res.json({
      message: 'Đã gửi mã OTP xác thực về số điện thoại.',
      expiresInSeconds: 180,
      ...(env.nodeEnv !== 'production' ? { demoOtp: code } : {})
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/otp/verify', guestFormLimiter, (req, res) => {
  const phone = String(req.body.soDienThoai || '').trim();
  const code = String(req.body.otp || '').trim();
  const store = getOtpStore();
  const entry = store.get(phone);

  if (!entry || entry.expiresAt < Date.now()) {
    return res.status(400).json({ error: 'Mã OTP không tồn tại hoặc đã hết hạn.' });
  }
  if (entry.code !== code) {
    return res.status(400).json({ error: 'Mã OTP không chính xác.' });
  }

  store.delete(phone);
  return res.json({ verified: true, soDienThoai: phone });
});

// 6. Thông tin tài khoản hiện tại & Danh sách xe yêu thích (Customer)
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const record =
      req.user.userType === 'staff'
        ? await findStaffById(req.user.id)
        : await findCustomerById(req.user.id);
    if (!record) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return res.json({ user: sanitizeUser(record, req.user.userType) });
  } catch (err) {
    return next(err);
  }
});

router.post('/favorites/:variantId', requireAuth, requireRoles('Customer'), async (req, res, next) => {
  try {
    const favorites = await toggleCustomerFavorite(req.user.id, req.params.variantId);
    return res.json({ favorites });
  } catch (err) {
    return next(err);
  }
});

export default router;
