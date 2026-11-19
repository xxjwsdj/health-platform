'use strict';
/**
 * 统一错误兜底 —— 安全自检项 3：错误信息不外泄。
 * 对外只返回 { code, message }；堆栈仅写服务端控制台，不进入响应体。
 */
const config = require('../config');
const { AppError, CODES, notFound } = require('../utils/errors');

function notFoundHandler(req, res, next) {
  next(notFound(`接口不存在：${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isApp = err instanceof AppError;

  // 服务端日志（仅服务端可见，不返回给客户端）
  if (!isApp || !config.isProd) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err && err.stack ? err.stack : err);
  }

  const status = isApp ? err.status : 500;
  const code = isApp ? err.code : CODES.SERVER_ERROR;
  const message = isApp ? err.message : '服务器内部错误，请稍后重试';

  // 兜底：绝不把 SQL、文件路径、堆栈带出
  return res.status(status).json({ code, message });
}

module.exports = { notFoundHandler, errorHandler };
