'use strict';
const express = require('express');
const ctrl = require('./assets.controller');
const { authenticate, requireRole } = require('../../middlewares/auth');
const { requireFields } = require('../../middlewares/validate');

const router = express.Router();
const manager = [authenticate, requireRole('admin', 'editor')];

router.get('/', ctrl.list); // 公开：素材与授权信息应可被审阅
router.post('/', ...manager, requireFields(['name', 'url']), ctrl.create);

module.exports = router;
