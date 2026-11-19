'use strict';
const bcrypt = require('bcryptjs');
const db = require('../../db');
const { signToken } = require('../../middlewares/auth');
const { publicUser } = require('../../utils/mask');
const { badRequest, conflict, unauthorized, notFound } = require('../../utils/errors');

async function register({ username, password, nickname, phone }) {
  const name = String(username || '').trim();
  if (name.length < 3 || name.length > 32) throw badRequest('用户名长度需在 3—32 位之间');
  if (String(password || '').length < 6) throw badRequest('密码长度不能少于 6 位');

  const exist = await db.findOne('users', { username: name });
  if (exist) throw conflict('用户名已被占用，请更换');

  const user = await db.create('users', {
    username: name,
    passwordHash: bcrypt.hashSync(String(password), 10),
    nickname: String(nickname || name).slice(0, 32),
    role: 'user', // 服务端固定角色，不信任客户端传入
    phone: String(phone || '').slice(0, 20),
    avatar: '',
    status: 1,
  });

  return { token: signToken(user), user: publicUser(user) };
}

async function login({ username, password }) {
  const user = await db.findOne('users', { username: String(username || '').trim() });
  // 统一提示，避免暴露「用户名是否存在」
  if (!user) throw unauthorized('用户名或密码错误');
  if (!Number(user.status)) throw unauthorized('该账号已被禁用，请联系管理员');

  const okPwd = bcrypt.compareSync(String(password || ''), user.passwordHash || '');
  if (!okPwd) throw unauthorized('用户名或密码错误');

  return { token: signToken(user), user: publicUser(user) };
}

async function getProfile(userId) {
  const user = await db.get('users', userId);
  if (!user) throw notFound('用户不存在');
  return publicUser(user);
}

module.exports = { register, login, getProfile };
