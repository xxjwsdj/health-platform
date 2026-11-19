'use strict';
const { ok, created } = require('../../utils/response');
const service = require('./questions.service');

async function list(req, res, next) {
  try {
    const { list, meta } = await service.listPublic(req.query, req.user);
    return ok(res, list, 'ok', meta);
  } catch (e) { next(e); }
}
async function mine(req, res, next) {
  try { return ok(res, await service.listMine(req.user.id)); } catch (e) { next(e); }
}
async function create(req, res, next) {
  try { return created(res, await service.create(req.user.id, req.body), '问题已提交，等待审核答复'); } catch (e) { next(e); }
}
async function answer(req, res, next) {
  try {
    const row = await service.answer(req.resourceId, req.body.answer, req.user.id);
    return ok(res, row, '答复已提交');
  } catch (e) { next(e); }
}
async function review(req, res, next) {
  try {
    const row = await service.review(req.resourceId, String(req.body.status || ''));
    return ok(res, row, '审核状态已更新');
  } catch (e) { next(e); }
}

module.exports = { list, mine, create, answer, review };
