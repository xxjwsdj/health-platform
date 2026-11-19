'use strict';
const express = require('express');
const ctrl = require('./articles.controller');
const { authenticate, optionalAuth, requireRole } = require('../../middlewares/auth');
const { requireFields, validate, parseId } = require('../../middlewares/validate');

const router = express.Router();
const manager = [authenticate, requireRole('admin', 'editor')];

// 公开：列表（携带 token 时管理端可查看草稿）
router.get('/', optionalAuth, ctrl.list);
// 公开：详情
router.get('/:id', optionalAuth, parseId, ctrl.detail);

// 管理：增删改与上下架
router.post(
  '/',
  ...manager,
  requireFields(['title', 'content', 'categoryId']),
  validate({ title: { max: 200 }, status: { type: 'enum', values: ['draft', 'published', 'offline'] } }),
  ctrl.create
);
router.put('/:id', ...manager, parseId, ctrl.update);
router.patch(
  '/:id/status',
  ...manager,
  parseId,
  requireFields(['status']),
  validate({ status: { type: 'enum', values: ['draft', 'published', 'offline'] } }),
  ctrl.setStatus
);
router.delete('/:id', ...manager, parseId, ctrl.remove);

module.exports = router;
