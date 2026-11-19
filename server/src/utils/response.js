'use strict';
/**
 * 统一响应封装 —— 所有接口返回 { code, message, data, meta? }
 * 与 docs/00-系统契约.md §1 完全一致。
 */
function ok(res, data = null, message = 'ok', meta) {
  const body = { code: 0, message, data };
  if (meta) body.meta = meta;
  return res.status(200).json(body);
}

function created(res, data = null, message = 'created') {
  return res.status(201).json({ code: 0, message, data });
}

function fail(res, status, code, message) {
  return res.status(status).json({ code, message });
}

module.exports = { ok, created, fail };
