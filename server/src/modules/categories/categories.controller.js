'use strict';
const { ok, created } = require('../../utils/response');
const service = require('./categories.service');

async function list(req, res, next) {
  try { return ok(res, await service.list()); } catch (e) { next(e); }
}
async function create(req, res, next) {
  try { return created(res, await service.create(req.body), '分类已创建'); } catch (e) { next(e); }
}
async function update(req, res, next) {
  try { return ok(res, await service.update(req.resourceId, req.body), '分类已更新'); } catch (e) { next(e); }
}
async function remove(req, res, next) {
  try { return ok(res, await service.remove(req.resourceId), '分类已删除'); } catch (e) { next(e); }
}

module.exports = { list, create, update, remove };
