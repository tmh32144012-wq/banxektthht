import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  dbMode: process.env.DB_MODE || 'auto', // 'auto' | 'mssql' | 'memory'
  db: {
    server: process.env.DB_SERVER || 'localhost',
    port: Number(process.env.DB_PORT || 1433),
    database: process.env.DB_NAME || 'MucardiDB',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '',
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERT !== 'false',
      connectTimeout: 4000,
      requestTimeout: 10000
    }
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'mucardi-dev-access-secret-2026',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'mucardi-dev-refresh-secret-2026',
    accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d'
  },
  paymentIpnSecret: process.env.PAYMENT_IPN_SECRET || 'mucardi-ipn-hmac-secret-2026'
};
