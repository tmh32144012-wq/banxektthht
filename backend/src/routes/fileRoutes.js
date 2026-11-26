import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { PRIVATE_LICENSE_DIR } from '../middleware/upload.js';
import { getTestDriveBookings } from '../repositories/store.js';

const router = Router();

/**
 * Truy cập ảnh GPLX lưu ở Private Storage (NFR03 / NĐ 13/2023/NĐ-CP)
 * Chỉ cho phép: Admin, Coordinator, hoặc chính Customer sở hữu lịch hẹn có ảnh GPLX đó.
 */
router.get('/license/:filename', requireAuth, async (req, res, next) => {
  try {
    const safeName = path.basename(req.params.filename);
    const { role, id } = req.user;

    if (!['Admin', 'Coordinator', 'Customer'].includes(role)) {
      return res.status(403).json({
        error: 'Bạn không có quyền xem ảnh giấy phép lái xe của khách hàng.'
      });
    }

    if (role === 'Customer') {
      const myBookings = await getTestDriveBookings({ maKH: id });
      const ownsFile = myBookings.some((b) => b.AnhGPLX === safeName);
      if (!ownsFile) {
        return res.status(403).json({ error: 'Bạn chỉ được xem ảnh GPLX thuộc hồ sơ của chính mình.' });
      }
    }

    const fullPath = path.join(PRIVATE_LICENSE_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Không tìm thấy tệp ảnh GPLX.' });
    }

    res.setHeader('Cache-Control', 'private, no-store');
    return res.sendFile(fullPath);
  } catch (err) {
    return next(err);
  }
});

export default router;
