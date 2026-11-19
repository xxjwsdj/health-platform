'use strict';
const db = require('../../db');
const { badRequest, notFound } = require('../../utils/errors');
const { AI_MEDIA_NOTE, REVIEW_NOTE, ARTICLE_DISCLAIMER } = require('../../utils/constants');

const STATUS = ['draft', 'published', 'offline'];

function nowStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const isManager = (viewer) => !!viewer && ['admin', 'editor'].includes(viewer.role);

async function categoryMap() {
  const { rows } = await db.list('categories');
  const map = {};
  rows.forEach((c) => { map[c.id] = c; });
  return map;
}

/** 列表 DTO：不返回正文，减小载荷 */
function toListDto(row, cats) {
  const cat = cats[row.categoryId];
  return {
    id: row.id,
    title: row.title,
    summary: row.summary || '',
    cover: row.cover || '',
    categoryId: row.categoryId,
    categoryName: cat ? cat.name : '未分类',
    categoryIcon: cat ? cat.icon : '📚',
    authorId: row.authorId,
    tags: row.tags || '',
    status: row.status,
    viewCount: Number(row.viewCount) || 0,
    favoriteCount: Number(row.favoriteCount) || 0,
    isAiCover: Number(row.isAiCover) || 0,
    aiDisclaimer: row.aiDisclaimer || '',
    publishedAt: row.publishedAt || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toDetailDto(row, cats) {
  const cat = cats[row.categoryId];
  return {
    ...toListDto(row, cats),
    content: row.content || '',
    source: row.source || '',
    reviewNote: row.reviewNote || REVIEW_NOTE,
    disclaimer: ARTICLE_DISCLAIMER,
    categoryDescription: cat ? cat.description : '',
  };
}

async function listArticles(query, viewer) {
  const { normalizePagination, buildMeta } = require('../../utils/paginate');
  const { page, pageSize } = normalizePagination(query);
  const manager = isManager(viewer);

  let status = String(query.status || 'published');
  if (!manager) status = 'published'; // 普通访客只能看已发布
  if (status === 'all' && !manager) status = 'published';

  const where = {};
  if (STATUS.includes(status)) where.status = status;
  if (query.categoryId && Number(query.categoryId) > 0) where.categoryId = Number(query.categoryId);

  const sorts = {
    latest: { field: 'publishedAt', dir: 'desc' },
    oldest: { field: 'publishedAt', dir: 'asc' },
    hottest: { field: 'viewCount', dir: 'desc' },
  };
  const order = sorts[String(query.sort || 'latest')] || sorts.latest;

  const { rows, total } = await db.list('articles', {
    where,
    page,
    pageSize,
    order,
    like: query.keyword ? { fields: ['title', 'summary', 'tags'], keyword: String(query.keyword) } : undefined,
  });

  const cats = await categoryMap();
  return {
    list: rows.map((r) => toListDto(r, cats)),
    meta: buildMeta(page, pageSize, total),
  };
}

async function getArticle(id, viewer) {
  const row = await db.get('articles', id);
  if (!row) throw notFound('文章不存在或已删除');

  const manager = isManager(viewer);
  if (row.status !== 'published' && !manager) throw notFound('文章不存在或已下线');

  // 仅公开文章累加阅读量，避免管理端反复刷新刷量
  if (row.status === 'published') {
    const updated = await db.increment('articles', id, 'viewCount', 1);
    if (updated) row.viewCount = updated.viewCount;
  }

  const cats = await categoryMap();
  return toDetailDto(row, cats);
}

function normalizePayload(payload) {
  const categoryId = Number(payload.categoryId);
  if (!categoryId) throw badRequest('请选择文章分类');
  const title = String(payload.title || '').trim();
  const content = String(payload.content || '').trim();
  if (!title) throw badRequest('标题不能为空');
  if (title.length > 200) throw badRequest('标题不能超过 200 个字符');
  if (!content) throw badRequest('正文不能为空');
  if (content.length > 20000) throw badRequest('正文不能超过 20000 个字符');

  const status = STATUS.includes(payload.status) ? payload.status : 'draft';
  return {
    title,
    summary: String(payload.summary || '').slice(0, 500),
    content,
    cover: String(payload.cover || '').slice(0, 255),
    categoryId,
    tags: String(payload.tags || '').slice(0, 255),
    source: String(payload.source || '').slice(0, 255),
    status,
  };
}

async function createArticle(payload, user) {
  const data = normalizePayload(payload);
  const cat = await db.get('categories', data.categoryId);
  if (!cat) throw badRequest('所选分类不存在');

  return db.create('articles', {
    ...data,
    authorId: user.id,
    viewCount: 0,
    favoriteCount: 0,
    isAiCover: data.cover ? 1 : 0,
    aiDisclaimer: data.cover ? AI_MEDIA_NOTE : '',
    reviewNote: REVIEW_NOTE,
    publishedAt: data.status === 'published' ? nowStr() : null,
  });
}

async function updateArticle(id, payload) {
  const exist = await db.get('articles', id);
  if (!exist) throw notFound('文章不存在');

  const data = normalizePayload({ ...exist, ...payload });
  const cat = await db.get('categories', data.categoryId);
  if (!cat) throw badRequest('所选分类不存在');

  const patch = {
    ...data,
    isAiCover: data.cover ? 1 : 0,
    aiDisclaimer: data.cover ? AI_MEDIA_NOTE : '',
  };
  if (data.status === 'published' && !exist.publishedAt) patch.publishedAt = nowStr();
  if (data.status !== 'published') patch.publishedAt = exist.publishedAt;

  return db.update('articles', id, patch);
}

async function setStatus(id, status) {
  if (!STATUS.includes(status)) throw badRequest('状态只能是 draft / published / offline');
  const exist = await db.get('articles', id);
  if (!exist) throw notFound('文章不存在');

  const patch = { status };
  if (status === 'published' && !exist.publishedAt) patch.publishedAt = nowStr();
  return db.update('articles', id, patch);
}

async function deleteArticle(id) {
  const exist = await db.get('articles', id);
  if (!exist) throw notFound('文章不存在');

  // 级联清理收藏记录，避免脏数据
  const favs = await db.list('favorites', { where: { articleId: id } });
  for (const f of favs.rows) await db.remove('favorites', f.id);

  await db.remove('articles', id);
  return { id };
}

module.exports = {
  listArticles, getArticle, createArticle, updateArticle, setStatus, deleteArticle,
  toListDto, categoryMap, nowStr,
};
