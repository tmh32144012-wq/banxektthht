import bcrypt from 'bcryptjs';
import { initDatabase, getPool, getDbMode, sql } from '../config/db.js';

async function syncPasswords() {
  await initDatabase();
  if (getDbMode() !== 'mssql') {
    console.log('Chế độ Memory Store tự tạo bcrypt hash trực tiếp khi khởi động. Không cần chạy script SQL.');
    return;
  }

  const hash = await bcrypt.hash('AutoLux@2026', 10);
  const pool = getPool();

  await pool
    .request()
    .input('Hash', sql.NVarChar(255), hash)
    .query(`
      UPDATE dbo.Staff_User SET MatKhauHash = @Hash;
      UPDATE dbo.Customer SET MatKhauHash = @Hash WHERE MatKhauHash IS NOT NULL;
    `);

  console.log('Đã đồng bộ mật khẩu bcrypt (AutoLux@2026) cho toàn bộ tài khoản mẫu trong AutoLuxDB.');
  process.exit(0);
}

syncPasswords().catch((err) => {
  console.error(err);
  process.exit(1);
});
