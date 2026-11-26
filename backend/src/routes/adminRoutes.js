import { Router } from 'express';
import {
  appraiseTradeIn,
  createInventoryUnit,
  getAuditLogs,
  getBankLoanPackages,
  getCars,
  getDashboardAnalytics,
  getDepositOrders,
  getFeeConfigs,
  getInventory,
  getLeads,
  getOutboxMessages,
  getStaffUsers,
  getTestDriveBookings,
  getTradeInRequests,
  processOutboxQueue,
  releaseExpiredDepositHolds,
  updateCarVariantPricing,
  updateDepositOrderStatus,
  updateFeeConfig,
  updateLead,
  updateTestDriveBooking
} from '../repositories/store.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

// Mọi route trong /api/admin đều yêu cầu đăng nhập nhân sự nội bộ
router.use(requireAuth);

// 1. Dashboard thống kê (Admin: toàn hệ thống, Accountant: thu chi cọc, Sales: KPI cá nhân, Coordinator: tổng quan lái thử)
router.get('/dashboard', requireRoles('Admin', 'Accountant', 'Sales', 'Coordinator'), async (req, res, next) => {
  try {
    const analytics = await getDashboardAnalytics();
    return res.json({ data: analytics, viewerRole: req.user.role });
  } catch (err) {
    return next(err);
  }
});

// 2. Danh sách nhân sự nội bộ (để Coordinator gán Sales & Admin phân bổ Lead)
router.get('/staff', requireRoles('Admin', 'Coordinator', 'Sales', 'Accountant'), async (_req, res, next) => {
  try {
    return res.json({ data: await getStaffUsers() });
  } catch (err) {
    return next(err);
  }
});

// 3. Quản lý danh mục xe & Bảng giá (Tất cả nhân sự nội bộ chỉ xem; chỉ Admin được chỉnh sửa)
router.get('/cars', requireRoles('Admin', 'Sales', 'Coordinator', 'Accountant'), async (_req, res, next) => {
  try {
    return res.json({ data: await getCars() });
  } catch (err) {
    return next(err);
  }
});

router.patch('/cars/:id/pricing', requireRoles('Admin'), async (req, res, next) => {
  try {
    const giaNiemYet = Number(req.body.GiaNiemYet);
    const giaKM = Number(req.body.GiaKM ?? 0);
    const trangThai = req.body.TrangThai || 'Còn hàng';

    if (!Number.isFinite(giaNiemYet) || giaNiemYet <= 0) {
      return res.status(400).json({ error: 'Giá niêm yết phải là số dương hợp lệ.' });
    }
    if (!Number.isFinite(giaKM) || giaKM < 0 || giaKM >= giaNiemYet) {
      return res.status(400).json({ error: 'Mức khuyến mãi (GiaKM) phải >= 0 và nhỏ hơn Giá niêm yết.' });
    }
    if (!['Còn hàng', 'Đặt trước', 'Hết hàng'].includes(trangThai)) {
      return res.status(400).json({ error: 'Trạng thái xe không hợp lệ.' });
    }

    const updated = await updateCarVariantPricing(
      req.params.id,
      { GiaNiemYet: giaNiemYet, GiaKM: giaKM, TrangThai: trangThai },
      req.user
    );
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy phiên bản xe.' });
    return res.json({ message: 'Cập nhật giá & trạng thái xe thành công.', data: updated });
  } catch (err) {
    return next(err);
  }
});

// 4. Quản lý Kho xe & Số khung VIN (Nhân sự xem tồn kho; chỉ Admin thêm mới VIN)
router.get('/inventory', requireRoles('Admin', 'Sales', 'Coordinator', 'Accountant'), async (req, res, next) => {
  try {
    const data = await getInventory({
      maPhienBan: req.query.maPhienBan,
      maShowroom: req.query.maShowroom,
      tinhTrangXe: req.query.tinhTrangXe
    });
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

router.post('/inventory', requireRoles('Admin'), async (req, res, next) => {
  try {
    const { MaPhienBan, MaMau, MaShowroom, SoKhungVIN, SoMay } = req.body;
    if (!MaPhienBan || !MaMau || !MaShowroom || !String(SoKhungVIN || '').trim() || !String(SoMay || '').trim()) {
      return res.status(400).json({ error: 'Thiếu thông tin bắt buộc: Phiên bản, Màu sắc, Showroom, Số khung VIN và Số máy.' });
    }
    const created = await createInventoryUnit(
      { ...req.body, SoKhungVIN: String(SoKhungVIN).trim(), SoMay: String(SoMay).trim() },
      req.user
    );
    return res.status(201).json({ message: 'Nhập kho xe theo số khung VIN thành công.', data: created });
  } catch (err) {
    if (err.statusCode === 409) return res.status(409).json({ error: err.message });
    return next(err);
  }
});

// 5. Quản lý & Điều phối Lịch hẹn lái thử (Calendar)
// Coordinator & Admin duyệt/gán xe/gán Sales; Sales xem lịch phụ trách & cập nhật hoàn thành lái thử
router.get('/test-drives', requireRoles('Admin', 'Coordinator', 'Sales'), async (req, res, next) => {
  try {
    const filter = req.user.role === 'Sales' ? { maNV: req.user.id } : {};
    const data = await getTestDriveBookings(filter);
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

router.patch('/test-drives/:id', requireRoles('Admin', 'Coordinator', 'Sales'), async (req, res, next) => {
  try {
    // Sales chỉ được cập nhật trạng thái 'Đã lái thử' hoặc ghi chú, không tự điều phối xe của người khác
    const patch =
      req.user.role === 'Sales'
        ? { TrangThai: req.body.TrangThai, GhiChu: req.body.GhiChu }
        : req.body;

    const updated = await updateTestDriveBooking(req.params.id, patch, req.user);
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy lịch hẹn lái thử.' });
    return res.json({ message: 'Cập nhật lịch hẹn lái thử thành công.', data: updated });
  } catch (err) {
    if (err.message?.includes('Xung đột lịch')) return res.status(409).json({ error: err.message });
    return next(err);
  }
});

// 6. Quản lý Đơn đặt cọc (Accountant duyệt xác nhận tiền cọc; Sales theo dõi & chuyển ký HĐMB; Admin toàn quyền)
router.get('/deposits', requireRoles('Admin', 'Accountant', 'Sales'), async (_req, res, next) => {
  try {
    return res.json({ data: await getDepositOrders() });
  } catch (err) {
    return next(err);
  }
});

router.patch('/deposits/:id/status', requireRoles('Admin', 'Accountant', 'Sales'), async (req, res, next) => {
  try {
    const { trangThai, ghiChu } = req.body;
    if (!trangThai) return res.status(400).json({ error: 'Thiếu trạng thái mới.' });

    // Phân quyền chặt theo ma trận RBAC TK-10:
    // Chỉ Accountant hoặc Admin mới được duyệt "Đã xác nhận tiền cọc" và "Đã hoàn cọc/Hủy"
    if (
      (trangThai === 'Đã xác nhận tiền cọc' || trangThai === 'Đã hoàn cọc/Hủy') &&
      !['Admin', 'Accountant'].includes(req.user.role)
    ) {
      return res.status(403).json({
        error: 'Chỉ Kế toán Showroom hoặc Admin mới có quyền xác nhận tiền cọc / hoàn cọc.'
      });
    }

    const updated = await updateDepositOrderStatus(req.params.id, { trangThai, ghiChu }, req.user);
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy đơn đặt cọc.' });
    return res.json({ message: 'Cập nhật trạng thái đơn cọc thành công.', data: updated });
  } catch (err) {
    return next(err);
  }
});

// 7. Quản lý & Thẩm định Thu cũ đổi mới (Coordinator thẩm định xe cũ; Sales tiếp nhận; Admin toàn quyền)
router.get('/trade-ins', requireRoles('Admin', 'Coordinator', 'Sales'), async (_req, res, next) => {
  try {
    return res.json({ data: await getTradeInRequests() });
  } catch (err) {
    return next(err);
  }
});

router.patch('/trade-ins/:id/appraise', requireRoles('Admin', 'Coordinator'), async (req, res, next) => {
  try {
    const updated = await appraiseTradeIn(req.params.id, req.body, req.user);
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy hồ sơ Thu cũ đổi mới.' });
    return res.json({ message: 'Đã cập nhật kết quả thẩm định xe cũ.', data: updated });
  } catch (err) {
    return next(err);
  }
});

// 8. Quản lý Lead khách hàng (Admin phân bổ Lead; Sales chăm sóc Lead được giao)
router.get('/leads', requireRoles('Admin', 'Sales'), async (req, res, next) => {
  try {
    const filter = req.user.role === 'Sales' ? { maNVPhuTrach: req.user.id } : {};
    return res.json({ data: await getLeads(filter) });
  } catch (err) {
    return next(err);
  }
});

router.patch('/leads/:id', requireRoles('Admin', 'Sales'), async (req, res, next) => {
  try {
    const patch =
      req.user.role === 'Sales'
        ? { TrangThai: req.body.TrangThai }
        : { TrangThai: req.body.TrangThai, MaNVPhuTrach: req.body.MaNVPhuTrach };
    const updated = await updateLead(req.params.id, patch, req.user);
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy Lead.' });
    return res.json({ message: 'Cập nhật Lead thành công.', data: updated });
  } catch (err) {
    return next(err);
  }
});

// 9. Cấu hình động Biểu phí lăn bánh, Ngân hàng, AuditLog, Outbox & Tác vụ bảo trì (Admin)
router.get('/fee-configs', requireRoles('Admin', 'Accountant'), async (_req, res, next) => {
  try {
    return res.json({ data: await getFeeConfigs() });
  } catch (err) {
    return next(err);
  }
});

router.put('/fee-configs/:id', requireRoles('Admin'), async (req, res, next) => {
  try {
    const tyLeTruocBa = Number(req.body.TyLeTruocBa);
    const tyLeTruocBaEV = Number(req.body.TyLeTruocBaEV ?? 0);
    const phiBienSo = Number(req.body.PhiBienSo);
    if (!Number.isFinite(tyLeTruocBa) || tyLeTruocBa < 0 || tyLeTruocBa > 0.5) {
      return res.status(400).json({ error: 'Tỷ lệ thuế trước bạ phải nằm trong khoảng 0% – 50%.' });
    }
    if (!Number.isFinite(phiBienSo) || phiBienSo < 0) {
      return res.status(400).json({ error: 'Phí cấp biển số không hợp lệ.' });
    }
    const updated = await updateFeeConfig(
      req.params.id,
      { TyLeTruocBa: tyLeTruocBa, TyLeTruocBaEV: tyLeTruocBaEV, PhiBienSo: phiBienSo },
      req.user
    );
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy cấu hình phí.' });
    return res.json({ message: 'Đã cập nhật cấu hình phí lăn bánh.', data: updated });
  } catch (err) {
    return next(err);
  }
});

router.get('/bank-packages', requireRoles('Admin', 'Accountant', 'Sales'), async (_req, res, next) => {
  try {
    return res.json({ data: await getBankLoanPackages() });
  } catch (err) {
    return next(err);
  }
});

router.get('/audit-logs', requireRoles('Admin', 'Accountant'), async (_req, res, next) => {
  try {
    return res.json({ data: await getAuditLogs(100) });
  } catch (err) {
    return next(err);
  }
});

router.get('/outbox', requireRoles('Admin'), async (_req, res, next) => {
  try {
    return res.json({ data: await getOutboxMessages(100) });
  } catch (err) {
    return next(err);
  }
});

router.post('/maintenance/release-holds', requireRoles('Admin'), async (_req, res, next) => {
  try {
    const released = await releaseExpiredDepositHolds();
    const sent = await processOutboxQueue();
    return res.json({ message: 'Đã chạy tác vụ giải phóng giữ chỗ và xử lý hàng đợi thông báo.', released, sent });
  } catch (err) {
    return next(err);
  }
});

export default router;
