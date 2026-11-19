'use strict';
/**
 * 业务错误与错误码（与 docs/00-系统契约.md §1 错误码表一致）
 */
const CODES = {
  OK: 0,
  BAD_REQUEST: 40001,
  UNAUTHORIZED: 40101,
  FORBIDDEN: 40301,
  NOT_FOUND: 40401,
  CONFLICT: 40901,
  RATE_LIMITED: 42901,
  SERVER_ERROR: 50000,
};

class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.expose = true; // 可安全对外展示
  }
}

const badRequest = (msg = '请求参数校验失败', details) => new AppError(400, CODES.BAD_REQUEST, msg, details);
const unauthorized = (msg = '未登录或登录已过期') => new AppError(401, CODES.UNAUTHORIZED, msg);
const forbidden = (msg = '权限不足') => new AppError(403, CODES.FORBIDDEN, msg);
const notFound = (msg = '资源不存在') => new AppError(404, CODES.NOT_FOUND, msg);
const conflict = (msg = '资源冲突') => new AppError(409, CODES.CONFLICT, msg);
const rateLimited = (msg = '请求过于频繁，请稍后再试') => new AppError(429, CODES.RATE_LIMITED, msg);
const serverError = (msg = '服务器内部错误') => new AppError(500, CODES.SERVER_ERROR, msg);

module.exports = {
  CODES, AppError,
  badRequest, unauthorized, forbidden, notFound, conflict, rateLimited, serverError,
};
