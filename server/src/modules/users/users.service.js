'use strict';
const db = require('../../db');
const { normalizePagination, buildMeta } = require('../../utils/paginate');
const { publicUser } = require('../../utils/mask');
const { badRequest, notFound } = require('../../utils/errors');

async function list(query = {}) {
  const { page, pageSize } = normalizePagination(query);
  const where = {};
  if (['admin', 'editor', 'user'].includes(query.role)) where.role = query.role;

  const { rows, total } = await db.list('users', {
    where,
    page,
    pageSize,
    order: { field: 'createdAt', dir: 'desc' },
    like: query.keyword ? { fields: ['username', 'nickname'], keyword: String(query.keyword) } : undefined,
  });

  // 安全自检项 2：统一走白名单脱敏，绝不返回 passwordHash
  return { list: rows.map(publicUser), meta: buildMeta(page, pageSize, total) };
}

async function setStatus(id, status) {
  if (![0, 1, '0', '1', true, false].includes(status)) throw badRequest('状态只能是 0 或 1');
  const user = await db.get('users', id);
  if (!user) throw notFound('用户不存在');
  const row = await db.update('users', id, { status: Number(status) ? 1 : 0 });
  return publicUser(row);
}

module.exports = { list, setStatus };
