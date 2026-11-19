'use strict';
const express = require('express');
const ctrl = require('./auth.controller');
const { requireFields, validate } = require('../../middlewares/validate');
const { authenticate } = require('../../middlewares/auth');
const { loginLimiter } = require('../../middlewares/rateLimit');

const router = express.Router();

router.post(
  '/register',
  loginLimiter,
  requireFields(['username', 'password']),
  validate({
    username: { max: 32, min: 3 },
    password: { max: 64, min: 6 },
    nickname: { max: 32 },
  }),
  ctrl.register
);

router.post(
  '/login',
  loginLimiter, // 安全自检：登录接口单独限流 10 次/分钟
  requireFields(['username', 'password']),
  ctrl.login
);

router.get('/profile', authenticate, ctrl.profile);

module.exports = router;
