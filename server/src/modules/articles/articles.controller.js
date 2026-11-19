'use strict';
const { ok, created } = require('../../utils/response');
const service = require('./articles.service');

async function list(req, res, next) {
  try {
    const { list, meta } = await service.listArticles(req.query, req.user);
    return ok(res, list, 'ok', meta);
  } catch (e) { next(e); }
}

async function detail(req, res, next) {
  try {
    return ok(res, await service.getArticle(req.resourceId, req.user));
  } catch (e) { next(e); }
}

async function create(req, res, next) {
  try {
    const row = await service.createArticle(req.body, req.user);
    return created(res, row, '文章已创建');
  } catch (e) { next(e); }
}

async function update(req, res, next) {
  try {
    const row = await service.updateArticle(req.resourceId, req.body);
    return ok(res, row, '文章已更新');
  } catch (e) { next(e); }
}

async function setStatus(req, res, next) {
  try {
    const row = await service.setStatus(req.resourceId, String(req.body.status || ''));
    return ok(res, row, '状态已更新');
  } catch (e) { next(e); }
}

async function remove(req, res, next) {
  try {
    const data = await service.deleteArticle(req.resourceId);
    return ok(res, data, '文章已删除');
  } catch (e) { next(e); }
}

module.exports = { list, detail, create, update, setStatus, remove };
