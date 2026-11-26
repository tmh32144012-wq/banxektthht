import sql from 'mssql';
import { env } from './env.js';

let pool = null;
let activeMode = 'memory';

export async function initDatabase() {
  if (env.dbMode === 'memory' || env.nodeEnv === 'test') {
    activeMode = 'memory';
    return { mode: activeMode, pool: null };
  }

  try {
    pool = await new sql.ConnectionPool(env.db).connect();
    activeMode = 'mssql';
    console.log(`[DB] Connected to SQL Server (${env.db.server}/${env.db.database})`);
    return { mode: activeMode, pool };
  } catch (err) {
    if (env.dbMode === 'mssql') {
      throw new Error(`Không thể kết nối SQL Server ở chế độ bắt buộc DB_MODE=mssql: ${err.message}`);
    }
    activeMode = 'memory';
    pool = null;
    console.warn(`[DB] SQL Server chưa khả dụng (${err.message}). Chuyển sang chế độ Memory Store tương thích đầy đủ 18 bảng.`);
    return { mode: activeMode, pool: null };
  }
}

export function getDbMode() {
  return activeMode;
}

export function getPool() {
  return pool;
}

export { sql };
