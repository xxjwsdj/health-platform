'use strict';
/**
 * 基础限流 —— 安全自检项 6。
 * 实现：内存滑动窗口（按 IP），适用于单实例教学/演示部署；
 * 生产多实例场景建议替换为 Redis 令牌桶。
 */
const config = require('../config');
const { rateLimited } = require('../utils/errors');

const buckets = new Map();

function createLimiter({ windowMs = config.rateLimit.windowMs, max = config.rateLimit.max, name = 'default' } = {}) {
  const limiter = (req, res, next) => {
    // 不同 limiter 必须使用独立命名空间，否则计数互相污染（如普通请求挤占登录配额）
    const key = `${name}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const now = Date.now();
    const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);

    if (list.length >= max) {
      const retryAfter = Math.ceil((windowMs - (now - list[0])) / 1000);
      res.setHeader('Retry-After', String(Math.max(retryAfter, 1)));
      res.setHeader('X-RateLimit-Limit', String(max));
      return next(rateLimited(`请求过于频繁，请 ${Math.max(retryAfter, 1)} 秒后再试`));
    }

    list.push(now);
    buckets.set(key, list);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(max - list.length, 0)));
    next();
  };
  limiter.windowMs = windowMs;
  limiter.max = max;
  return limiter;
}

const globalLimiter = createLimiter({ name: 'global' });
const loginLimiter = createLimiter({ max: config.rateLimit.loginMax, name: 'login' });

// 定期清理过期桶，避免内存无限增长
const cleaner = setInterval(() => {
  const now = Date.now();
  for (const [key, list] of buckets) {
    const alive = list.filter((t) => now - t < config.rateLimit.windowMs);
    if (alive.length) buckets.set(key, alive);
    else buckets.delete(key);
  }
}, 60 * 1000);
if (cleaner.unref) cleaner.unref();

module.exports = { createLimiter, globalLimiter, loginLimiter };
