'use strict';
/**
 * 全局输入净化中间件 —— 防 XSS（任务5 检查表 XSS 项）。
 * 对 body / query / params 中的字符串做深度净化。
 */
const { sanitizeDeep } = require('../utils/sanitize');

function sanitizeBody(req, res, next) {
  if (req.body && typeof req.body === 'object') req.body = sanitizeDeep(req.body);
  if (req.query && typeof req.query === 'object') {
    Object.assign(req.query, sanitizeDeep(req.query));
  }
  if (req.params && typeof req.params === 'object') {
    Object.assign(req.params, sanitizeDeep(req.params));
  }
  next();
}

module.exports = { sanitizeBody };
