'use strict';
const express = require('express');
const { ok } = require('../../utils/response');
const service = require('./users.service');
const { authenticate, requireRole } = require('../../middlewares/auth');
const { parseId, requireFields } = require('../../middlewares/validate');

const router = express.Router();

router.get('/', authenticate, requireRole('admin', 'editor'), async (req, res, next) => {
  try {
    const { list, meta } = await service.list(req.query);
    return ok(res, list, 'ok', meta);
  } catch (e) { next(e); }
});

router.patch(
  '/:id/status',
  authenticate,
  requireRole('admin'),
  parseId,
  requireFields(['status']),
  async (req, res, next) => {
    try { return ok(res, await service.setStatus(req.resourceId, req.body.status), '用户状态已更新'); } catch (e) { next(e); }
  }
);

module.exports = router;
