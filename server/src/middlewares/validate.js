'use strict';
/**
 * 请求参数校验（轻量、无第三方依赖）。
 * 校验失败统一抛 40001，由 errorHandler 统一收口。
 */
const { badRequest } = require('../utils/errors');

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** 必填字段校验 */
function requireFields(fields) {
  return (req, res, next) => {
    const body = req.body || {};
    const missing = fields.filter((f) => isEmpty(body[f]));
    if (missing.length) {
      return next(badRequest(`缺少必填字段：${missing.join('、')}`));
    }
    next();
  };
}

/** 长度 / 范围校验：rules = { field: { max: 200, min: 1, type: 'string'|'number'|'enum', values: [...] } } */
function validate(rules) {
  return (req, res, next) => {
    const source = { ...(req.body || {}), ...(req.params || {}) };
    for (const [field, rule] of Object.entries(rules)) {
      const v = source[field];
      if (isEmpty(v)) {
        if (rule.required) return next(badRequest(`字段 ${field} 不能为空`));
        continue;
      }
      if (rule.type === 'number' && !Number.isFinite(Number(v))) {
        return next(badRequest(`字段 ${field} 必须是数字`));
      }
      if (rule.type === 'enum' && !rule.values.includes(String(v))) {
        return next(badRequest(`字段 ${field} 只能是：${rule.values.join(' / ')}`));
      }
      if (rule.max && String(v).length > rule.max) {
        return next(badRequest(`字段 ${field} 长度不能超过 ${rule.max} 个字符`));
      }
      if (rule.min && String(v).length < rule.min) {
        return next(badRequest(`字段 ${field} 长度不能少于 ${rule.min} 个字符`));
      }
      if (rule.type === 'number' && rule.gte !== undefined && Number(v) < rule.gte) {
        return next(badRequest(`字段 ${field} 不能小于 ${rule.gte}`));
      }
    }
    next();
  };
}

/** 解析并校验路径 id（正整数） */
function parseId(req, res, next) {
  const raw = req.params.id;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return next(badRequest('无效的资源 ID'));
  req.resourceId = id;
  next();
}

module.exports = { requireFields, validate, parseId };
