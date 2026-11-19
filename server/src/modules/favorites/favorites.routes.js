'use strict';
const express = require('express');
const ctrl = require('./favorites.controller');
const { authenticate } = require('../../middlewares/auth');
const { requireFields } = require('../../middlewares/validate');

const router = express.Router();

router.use(authenticate); // 收藏相关全部需要登录
router.get('/', ctrl.list);
router.post('/', requireFields(['articleId']), ctrl.add);
router.delete('/:articleId', ctrl.remove);

module.exports = router;
