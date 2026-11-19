'use strict';
const { ok, created } = require('../../utils/response');
const service = require('./auth.service');

async function register(req, res, next) {
  try {
    const data = await service.register(req.body);
    return created(res, data, '注册成功');
  } catch (e) { next(e); }
}

async function login(req, res, next) {
  try {
    const data = await service.login(req.body);
    return ok(res, data, '登录成功');
  } catch (e) { next(e); }
}

async function profile(req, res, next) {
  try {
    const data = await service.getProfile(req.user.id);
    return ok(res, data);
  } catch (e) { next(e); }
}

module.exports = { register, login, profile };
