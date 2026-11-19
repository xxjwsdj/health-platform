'use strict';
const db = require('../../db');
const { normalizePagination, buildMeta } = require('../../utils/paginate');
const { badRequest, notFound, conflict } = require('../../utils/errors');
const { toListDto, categoryMap } = require('../articles/articles.service');

async function list(userId, query) {
  const { page, pageSize } = normalizePagination(query);
  const { rows, total } = await db.list('favorites', {
    where: { userId },
    page,
    pageSize,
    order: { field: 'createdAt', dir: 'desc' },
  });

  const cats = await categoryMap();
  const list = [];
  for (const f of rows) {
    const a = await db.get('articles', f.articleId);
    if (!a) continue; // 文章可能已被删除
    list.push({ ...toListDto(a, cats), favoritedAt: f.createdAt });
  }
  return { list, meta: buildMeta(page, pageSize, total) };
}

async function add(userId, articleId) {
  const id = Number(articleId);
  if (!id) throw badRequest('缺少 articleId');
  const article = await db.get('articles', id);
  if (!article) throw notFound('文章不存在');
  if (article.status !== 'published') throw badRequest('仅可收藏已发布的文章');

  const exist = await db.findOne('favorites', { userId, articleId: id });
  if (exist) throw conflict('你已收藏过这篇文章');

  const row = await db.create('favorites', { userId, articleId: id });
  await db.increment('articles', id, 'favoriteCount', 1);
  return { id: row.id, articleId: id };
}

async function remove(userId, articleId) {
  const id = Number(articleId);
  if (!id) throw badRequest('缺少 articleId');
  const exist = await db.findOne('favorites', { userId, articleId: id });
  if (!exist) throw notFound('尚未收藏该文章');

  await db.remove('favorites', exist.id);
  const article = await db.get('articles', id);
  if (article && Number(article.favoriteCount) > 0) {
    await db.update('articles', id, { favoriteCount: Number(article.favoriteCount) - 1 });
  }
  return { articleId: id };
}

module.exports = { list, add, remove };
