'use strict';
const { ok } = require('../../utils/response');
const service = require('./stats.service');

async function overview(req, res, next) {
  try { return ok(res, await service.overview()); } catch (e) { next(e); }
}

module.exports = { overview };
