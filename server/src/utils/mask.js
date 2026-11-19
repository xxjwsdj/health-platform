'use strict';
/**
 * 敏感字段脱敏 —— 安全自检项 2。
 * 规则：password_hash 永不外传；手机号中间四位打码；不返回内部备注字段。
 */
function maskPhone(phone) {
  if (!phone) return '';
  const s = String(phone);
  if (s.length < 7) return s.replace(/.(?=.{2})/g, '*');
  return s.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
}

/** 对外暴露的用户对象（白名单策略，彻底杜绝 password_hash 泄漏） */
function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    role: user.role,
    phone: maskPhone(user.phone),
    avatar: user.avatar || '',
    status: user.status,
    createdAt: user.createdAt,
  };
}

module.exports = { maskPhone, publicUser };
