'use strict';
/**
 * 输入净化 —— 防 XSS（任务5 检查表 XSS 项）。
 * 策略：剥离 <script>/<style> 整段，转义剩余标签尖括号，去掉 javascript: 协议与内联事件属性。
 * 注意：不做 HTML 富文本白名单渲染，前端禁止 v-html。
 */
const SCRIPT_BLOCK = /<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const DANGEROUS_ATTR = /\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const JS_PROTOCOL = /javascript\s*:/gi;

function sanitizeString(input) {
  if (typeof input !== 'string') return input;
  return input
    .replace(SCRIPT_BLOCK, '')
    .replace(DANGEROUS_ATTR, '')
    .replace(JS_PROTOCOL, '')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeDeep(value) {
  if (typeof value === 'string') return sanitizeString(value);
  if (Array.isArray(value)) return value.map(sanitizeDeep);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) out[key] = sanitizeDeep(value[key]);
    return out;
  }
  return value;
}

module.exports = { sanitizeString, sanitizeDeep };
