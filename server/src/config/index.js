'use strict';
/**
 * 全局配置：统一读取环境变量，提供安全默认值。
 * 对应《需求与设计说明书》§系统架构 与 docs/00-系统契约.md §4 安全约定。
 */
const path = require('path');
const fs = require('fs');

const serverRoot = path.resolve(__dirname, '../..');

// 仅当 .env 存在时加载，避免 dotenv 打印缺失提示
const envFile = path.join(serverRoot, '.env');
if (fs.existsSync(envFile)) {
  require('dotenv').config({ path: envFile });
} else {
  require('dotenv').config({ path: path.join(serverRoot, '.env.example') });
}

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const env = process.env.NODE_ENV || 'development';

module.exports = {
  serverRoot,
  projectRoot: path.resolve(serverRoot, '..'),
  env,
  isProd: env === 'production',
  port: num(process.env.PORT, 3000),

  jwt: {
    secret: process.env.JWT_SECRET || 'healthknow_dev_secret_please_change_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },

  db: {
    driver: (process.env.DB_DRIVER || 'json').toLowerCase(),
    dataFile: path.join(serverRoot, 'data', 'db.json'),
    host: process.env.DB_HOST || '127.0.0.1',
    port: num(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'health_know',
    connectionLimit: num(process.env.DB_CONNECTION_LIMIT, 10),
  },

  cors: {
    origins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://localhost:8080')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },

  rateLimit: {
    windowMs: num(process.env.RATE_LIMIT_WINDOW_MS, 60 * 1000),
    max: num(process.env.RATE_LIMIT_MAX, 120),
    loginMax: num(process.env.RATE_LIMIT_LOGIN_MAX, 10),
  },

  // AIGC 素材静态托管目录：health-platform/assets
  assetsDir: path.resolve(serverRoot, '..', 'assets'),
};
