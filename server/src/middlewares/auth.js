'use strict';
/**
 * 鉴权中间件 —— 安全自检项 5：关键接口有鉴权。
 * JWT 校验 + 角色校验（admin / editor / user）。
 */
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { unauthorized, forbidden } = require('../utils/errors');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, username: user.username },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function authenticate(req, res, next) {
  const token = readToken(req);
  if (!token) return next(unauthorized('请先登录'));

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch (e) {
    return next(unauthorized('登录状态无效或已过期，请重新登录'));
  }

  const user = await db.get('users', payload.sub);
  if (!user || !Number(user.status)) return next(unauthorized('账号不存在或已被禁用'));

  req.user = user; // 完整用户对象（含 passwordHash，仅服务端内部使用，禁止直接返回）
  next();
}

/** 可选鉴权：有 token 就解析，没有也放行（用于公开接口按角色返回不同字段） */
async function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    const user = await db.get('users', payload.sub);
    if (user && Number(user.status)) req.user = user;
  } catch (e) {
    /* 忽略无效 token，按匿名处理 */
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(unauthorized('请先登录'));
    if (!roles.includes(req.user.role)) {
      return next(forbidden(`该操作需要 ${roles.join(' / ')} 权限`));
    }
    next();
  };
}

module.exports = { signToken, authenticate, optionalAuth, requireRole };
