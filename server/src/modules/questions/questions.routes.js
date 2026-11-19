'use strict';
const express = require('express');
const ctrl = require('./questions.controller');
const { authenticate, requireRole, optionalAuth } = require('../../middlewares/auth');
const { requireFields, parseId } = require('../../middlewares/validate');

const router = express.Router();
const manager = [authenticate, requireRole('admin', 'editor')];

router.get('/', optionalAuth, ctrl.list);        // 公开：已答复问答；管理端可见全部状态
router.get('/mine', authenticate, ctrl.mine);     // 我的提问（须在 /:id 之前注册）
router.post('/', authenticate, requireFields(['title', 'content']), ctrl.create);
router.post('/:id/answer', ...manager, parseId, requireFields(['answer']), ctrl.answer);
router.patch('/:id/review', ...manager, parseId, requireFields(['status']), ctrl.review);

module.exports = router;
