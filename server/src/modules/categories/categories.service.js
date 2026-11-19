'use strict';
const db = require('../../db');
const { badRequest, notFound, conflict } = require('../../utils/errors');

async function list() {
  const { rows } = await db.list('categories', { order: { field: 'sortOrder', dir: 'asc' } });
  const arts = await db.list('articles', { where: { status: 'published' } });
  const counts = {};
  arts.rows.forEach((a) => { counts[a.categoryId] = (counts[a.categoryId] || 0) + 1; });

  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    icon: c.icon,
    description: c.description,
    sortOrder: c.sortOrder,
    articleCount: counts[c.id] || 0,
  }));
}

function normalize(payload) {
  const name = String(payload.name || '').trim();
  if (!name) throw badRequest('分类名称不能为空');
  if (name.length > 32) throw badRequest('分类名称不能超过 32 个字符');
  const slug = String(payload.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9-]{2,32}$/.test(slug)) throw badRequest('分类标识只能是小写字母、数字或短横线（2—32 位）');
  return {
    name,
    slug,
    icon: String(payload.icon || '📚').slice(0, 8),
    description: String(payload.description || '').slice(0, 255),
    sortOrder: Number.isFinite(Number(payload.sortOrder)) ? Number(payload.sortOrder) : 99,
  };
}

async function create(payload) {
  const data = normalize(payload);
  if (await db.findOne('categories', { name: data.name })) throw conflict('分类名称已存在');
  if (await db.findOne('categories', { slug: data.slug })) throw conflict('分类标识已存在');
  return db.create('categories', data);
}

async function update(id, payload) {
  const exist = await db.get('categories', id);
  if (!exist) throw notFound('分类不存在');
  const data = normalize({ ...exist, ...payload });

  const sameName = await db.findOne('categories', { name: data.name });
  if (sameName && String(sameName.id) !== String(id)) throw conflict('分类名称已存在');
  const sameSlug = await db.findOne('categories', { slug: data.slug });
  if (sameSlug && String(sameSlug.id) !== String(id)) throw conflict('分类标识已存在');

  return db.update('categories', id, data);
}

async function remove(id) {
  const exist = await db.get('categories', id);
  if (!exist) throw notFound('分类不存在');

  const used = await db.count('articles', { categoryId: id });
  if (used > 0) throw conflict(`该分类下还有 ${used} 篇文章，请先移动或删除文章`);

  await db.remove('categories', id);
  return { id };
}

module.exports = { list, create, update, remove };
