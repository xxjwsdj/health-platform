'use strict';
/**
 * 分页工具 —— 安全自检项 4：分页参数必须有上限。
 * 任何接口传入 pageSize=999999 都会被强制截断为 MAX_PAGE_SIZE。
 */
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

function normalizePagination(query = {}) {
  let page = parseInt(query.page, 10);
  let pageSize = parseInt(query.pageSize, 10);

  if (!Number.isFinite(page) || page < 1) page = DEFAULT_PAGE;
  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = DEFAULT_PAGE_SIZE;
  if (pageSize > MAX_PAGE_SIZE) pageSize = MAX_PAGE_SIZE; // 硬上限
  if (page > 100000) page = 100000; // 防止 offset 溢出

  return { page, pageSize, offset: (page - 1) * pageSize };
}

function buildMeta(page, pageSize, total) {
  return {
    page,
    pageSize,
    total,
    totalPages: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
  };
}

module.exports = { normalizePagination, buildMeta, MAX_PAGE_SIZE, DEFAULT_PAGE_SIZE };
