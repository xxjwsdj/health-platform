'use strict';
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { sanitizeBody } = require('./middlewares/sanitize');
const { globalLimiter } = require('./middlewares/rateLimit');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const routes = require('./routes');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

// CORS：白名单 + 本地开发端口放行
const LOCAL_HOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true); // 同源 / 服务端调用 / uni-app 原生请求
    if (config.cors.origins.includes(origin) || LOCAL_HOST.test(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
}));

// 请求体大小限制（防超大 payload 拖垮服务）
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

app.use(sanitizeBody);   // 全局 XSS 过滤
app.use(globalLimiter);  // 全局基础限流

// 静态托管 AIGC 素材：/assets/images/*.webp
app.use('/assets', express.static(config.assetsDir, { maxAge: '7d', fallthrough: true }));

app.get('/', (req, res) => {
  res.json({
    code: 0,
    message: '康知 HealthKnow API 运行中',
    data: { apiBase: '/api/v1', health: '/api/v1/health', docs: '见 docs/02-接口文档.md' },
  });
});

app.use('/api/v1', routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
