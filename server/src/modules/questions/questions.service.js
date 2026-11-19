'use strict';
const db = require('../../db');
const { normalizePagination, buildMeta } = require('../../utils/paginate');
const { badRequest, notFound } = require('../../utils/errors');
const { QA_DISCLAIMER } = require('../../utils/constants');

function nowStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function catMap() {
  const { rows } = await db.list('categories');
  const map = {};
  rows.forEach((c) => { map[c.id] = c; });
  return map;
}

async function userMap() {
  const { rows } = await db.list('users');
  const map = {};
  rows.forEach((u) => { map[u.id] = u; });
  return map;
}

function dto(row, cats, users) {
  const cat = cats[row.categoryId];
  const asker = users[row.userId];
  const answerer = users[row.answererId];
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    answer: row.answer || '',
    status: row.status,
    categoryId: row.categoryId,
    categoryName: cat ? cat.name : '未分类',
    askerName: asker ? asker.nickname || asker.username : '匿名用户',
    answererName: answerer ? answerer.nickname || answerer.username : '',
    createdAt: row.createdAt,
    answeredAt: row.answeredAt || null,
  };
}

async function listPublic(query, viewer) {
  const { page, pageSize } = normalizePagination(query);
  const manager = !!viewer && ['admin', 'editor'].includes(viewer.role);

  // 管理端可见全部状态（供审核），公开访客仅见已答复
  let where = { status: 'answered' };
  let order = { field: 'answeredAt', dir: 'desc' };
  if (manager) {
    where = query.status && query.status !== 'all' ? { status: query.status } : {};
    order = { field: 'createdAt', dir: 'desc' };
  }

  const { rows, total } = await db.list('questions', {
    where,
    page,
    pageSize,
    order,
  });
  const [cats, users] = await Promise.all([catMap(), userMap()]);
  return { list: rows.map((r) => dto(r, cats, users)), meta: buildMeta(page, pageSize, total) };
}

async function listMine(userId) {
  const { rows } = await db.list('questions', {
    where: { userId },
    order: { field: 'createdAt', dir: 'desc' },
  });
  const [cats, users] = await Promise.all([catMap(), userMap()]);
  return rows.map((r) => dto(r, cats, users));
}

async function create(userId, payload) {
  const title = String(payload.title || '').trim();
  const content = String(payload.content || '').trim();
  if (!title) throw badRequest('问题标题不能为空');
  if (title.length > 200) throw badRequest('问题标题不能超过 200 个字符');
  if (!content) throw badRequest('问题描述不能为空');
  if (content.length > 2000) throw badRequest('问题描述不能超过 2000 个字符');

  const categoryId = Number(payload.categoryId) || null;
  if (categoryId) {
    const cat = await db.get('categories', categoryId);
    if (!cat) throw badRequest('所选分类不存在');
  }

  return db.create('questions', {
    userId,
    title,
    content,
    categoryId,
    answer: null,
    answererId: null,
    status: 'pending',
    answeredAt: null,
  });
}

async function answer(id, answerText, answererId) {
  const row = await db.get('questions', id);
  if (!row) throw notFound('问题不存在');
  const text = String(answerText || '').trim();
  if (!text) throw badRequest('答复内容不能为空');
  if (text.length > 3000) throw badRequest('答复内容不能超过 3000 个字符');

  // 合规：答复末尾强制追加免责声明（避免重复追加）
  const finalAnswer = text.includes(QA_DISCLAIMER) ? text : `${text}\n\n${QA_DISCLAIMER}`;
  return db.update('questions', id, {
    answer: finalAnswer,
    answererId,
    status: 'answered',
    answeredAt: nowStr(),
  });
}

async function review(id, status) {
  if (!['answered', 'rejected'].includes(status)) throw badRequest('审核状态只能是 answered / rejected');
  const row = await db.get('questions', id);
  if (!row) throw notFound('问题不存在');
  if (status === 'answered' && !row.answer) throw badRequest('请先填写答复内容再通过审核');
  return db.update('questions', id, { status });
}

module.exports = { listPublic, listMine, create, answer, review };
