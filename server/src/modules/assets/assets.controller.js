'use strict';
const { ok, created } = require('../../utils/response');
const service = require('./assets.service');

async function list(req, res, next) {
  try { return ok(res, await service.list(req.query)); } catch (e) { next(e); }
}
async function create(req, res, next) {
  try { return created(res, await service.create(req.body), '素材已登记'); } catch (e) { next(e); }
}

module.exports = { list, create };
