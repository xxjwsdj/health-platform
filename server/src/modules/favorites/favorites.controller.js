'use strict';
const { ok, created } = require('../../utils/response');
const service = require('./favorites.service');

async function list(req, res, next) {
  try {
    const { list, meta } = await service.list(req.user.id, req.query);
    return ok(res, list, 'ok', meta);
  } catch (e) { next(e); }
}
async function add(req, res, next) {
  try { return created(res, await service.add(req.user.id, req.body.articleId), '收藏成功'); } catch (e) { next(e); }
}
async function remove(req, res, next) {
  try { return ok(res, await service.remove(req.user.id, req.params.articleId), '已取消收藏'); } catch (e) { next(e); }
}

module.exports = { list, add, remove };
