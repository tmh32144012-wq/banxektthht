import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

export const PRIVATE_LICENSE_DIR = path.join(backendRoot, 'private_uploads', 'licenses');
export const PUBLIC_TRADEIN_DIR = path.join(backendRoot, 'uploads', 'tradein');

fs.mkdirSync(PRIVATE_LICENSE_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_TRADEIN_DIR, { recursive: true });

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

/**
 * Kiểm tra magic bytes thực của tệp ảnh để tránh giả mạo phần mở rộng (Security NFR03)
 */
export function hasValidImageMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  return false;
}

const memoryStorage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_MIMES.has(file.mimetype)) {
    return cb(new Error('Chỉ chấp nhận tệp ảnh định dạng JPEG, PNG hoặc WebP.'));
  }
  return cb(null, true);
};

export const uploadLicenseMemory = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter
});

export const uploadTradeInMemory = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_FILE_SIZE, files: 6 },
  fileFilter
});

export function saveValidatedImage(file, targetDir, prefix) {
  if (!hasValidImageMagicBytes(file.buffer)) {
    throw new Error(`Tệp '${file.originalname}' không phải ảnh hợp lệ (lỗi kiểm tra magic bytes).`);
  }
  const ext = file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg';
  const safeName = `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(targetDir, safeName);
  fs.writeFileSync(fullPath, file.buffer);
  return safeName;
}
