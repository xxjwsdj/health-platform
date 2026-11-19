'use strict';
/**
 * 接口自动化测试（node:test + 内置 fetch）
 * 运行：npm test
 * 覆盖：健康检查、认证、鉴权/越权、分页上限、注入与 XSS、脱敏、
 *       文章 CRUD、收藏、问答审核、限流。
 */
const os = require('os');
const path = require('path');
const fs = require('fs');

// 必须在 require 业务模块之前指定独立数据文件，避免污染开发数据
const TEST_DB = path.join(os.tmpdir(), `healthknow-test-${Date.now()}.json`);
process.env.DB_DATA_FILE = TEST_DB;
process.env.DB_DRIVER = 'json';
process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');

let server;
let base;
const tokens = {};

async function api(p, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + p, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}

test.before(async () => {
  await db.init();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
});

test.after(async () => {
  await new Promise((r) => server.close(r));
  try { fs.unlinkSync(TEST_DB); } catch (e) { /* ignore */ }
});

test('健康检查返回 ok', async () => {
  const { status, body } = await api('/health');
  assert.strictEqual(status, 200);
  assert.strictEqual(body.code, 0);
  assert.strictEqual(body.data.status, 'ok');
});

test('管理员登录成功并返回 token', async () => {
  const { status, body } = await api('/auth/login', {
    method: 'POST',
    body: { username: 'admin', password: 'Admin@123' },
  });
  assert.strictEqual(status, 200);
  assert.ok(body.data.token);
  assert.strictEqual(body.data.user.role, 'admin');
  tokens.admin = body.data.token;
});

test('[脱敏] 登录响应不含密码哈希', async () => {
  const { body } = await api('/auth/login', {
    method: 'POST',
    body: { username: 'editor', password: 'Editor@123' },
  });
  tokens.editor = body.data.token;
  const raw = JSON.stringify(body);
  assert.ok(!/passwordHash|password_hash|password/i.test(raw), '响应中不得出现密码字段');
  assert.match(body.data.user.phone, /^\d{3}\*{4}\d{4}$/, '手机号应脱敏');
});

test('错误密码返回 401 且不暴露账号是否存在', async () => {
  const a = await api('/auth/login', { method: 'POST', body: { username: 'admin', password: 'wrong-pass' } });
  const b = await api('/auth/login', { method: 'POST', body: { username: 'nobody', password: 'wrong-pass' } });
  assert.strictEqual(a.status, 401);
  assert.strictEqual(b.status, 401);
  assert.strictEqual(a.body.message, b.body.message, '两种失败应返回相同提示');
});

test('[鉴权] 未登录访问看板被拒绝', async () => {
  const { status, body } = await api('/stats/overview');
  assert.strictEqual(status, 401);
  assert.strictEqual(body.code, 40101);
});

test('[越权] 普通用户访问管理接口返回 403', async () => {
  const login = await api('/auth/login', { method: 'POST', body: { username: 'user', password: 'User@123' } });
  tokens.user = login.body.data.token;
  const { status, body } = await api('/stats/overview', { token: tokens.user });
  assert.strictEqual(status, 403);
  assert.strictEqual(body.code, 40301);
});

test('[分页上限] pageSize=999 被强制截断为 50', async () => {
  const { body } = await api('/articles?page=1&pageSize=999&status=all', { token: tokens.admin });
  assert.strictEqual(body.meta.pageSize, 50);
});

test('[注入] 恶意 keyword 不会导致 500', async () => {
  const { status, body } = await api(`/articles?keyword=${encodeURIComponent("' OR 1=1 --")}`);
  assert.strictEqual(status, 200);
  assert.strictEqual(body.code, 0);
});

test('文章详情自动累加阅读量', async () => {
  const first = await api('/articles/1');
  const second = await api('/articles/1');
  assert.ok(second.body.data.viewCount >= first.body.data.viewCount);
  assert.ok(second.body.data.content.length > 100, '详情应返回正文');
  assert.ok(second.body.data.disclaimer.includes('不能替代医生'), '必须包含免责声明');
});

test('[XSS] 文章标题中的 script 标签被转义', async () => {
  const { status, body } = await api('/articles', {
    method: 'POST',
    token: tokens.admin,
    body: {
      title: '<script>alert(1)</script>测试标题',
      content: '测试正文内容，用于验证 XSS 过滤，长度足够。',
      categoryId: 1,
      status: 'draft',
    },
  });
  assert.strictEqual(status, 201);
  assert.ok(!body.data.title.includes('<script'), '返回内容不应含未转义的 script 标签');
});

test('文章 CRUD 全流程', async () => {
  const created = await api('/articles', {
    method: 'POST',
    token: tokens.editor,
    body: { title: '自动化测试文章', summary: '摘要', content: '正文内容足够长用于测试。', categoryId: 2, status: 'draft' },
  });
  assert.strictEqual(created.status, 201);
  const id = created.body.data.id;

  const updated = await api(`/articles/${id}`, {
    method: 'PUT', token: tokens.editor, body: { title: '自动化测试文章（已更新）' },
  });
  assert.strictEqual(updated.body.data.title, '自动化测试文章（已更新）');

  const published = await api(`/articles/${id}/status`, {
    method: 'PATCH', token: tokens.editor, body: { status: 'published' },
  });
  assert.strictEqual(published.body.data.status, 'published');
  assert.ok(published.body.data.publishedAt);

  const removed = await api(`/articles/${id}`, { method: 'DELETE', token: tokens.admin });
  assert.strictEqual(removed.status, 200);
});

test('分类被文章引用时不可删除', async () => {
  const { status, body } = await api('/categories/1', { method: 'DELETE', token: tokens.admin });
  assert.strictEqual(status, 409);
  assert.strictEqual(body.code, 40901);
});

test('收藏：新增 → 列表 → 取消', async () => {
  const add = await api('/favorites', { method: 'POST', token: tokens.user, body: { articleId: 2 } });
  assert.ok([201, 200].includes(add.status));

  const list = await api('/favorites', { token: tokens.user });
  assert.ok(list.body.data.length >= 1);

  const del = await api('/favorites/2', { method: 'DELETE', token: tokens.user });
  assert.strictEqual(del.status, 200);
});

test('问答：提交后待审核，答复后自动追加免责声明', async () => {
  const created = await api('/questions', {
    method: 'POST', token: tokens.user,
    body: { title: '测试提问标题', content: '测试提问内容', categoryId: 1 },
  });
  assert.strictEqual(created.status, 201);
  const id = created.body.data.id;
  assert.strictEqual(created.body.data.status, 'pending');

  const answered = await api(`/questions/${id}/answer`, {
    method: 'POST', token: tokens.admin, body: { answer: '这是测试答复内容。' },
  });
  assert.strictEqual(answered.body.data.status, 'answered');
  assert.ok(answered.body.data.answer.includes('不能替代医生'), '答复应追加免责声明');
});

test('素材清单可公开审阅且带 AI 标识', async () => {
  const { body } = await api('/assets');
  assert.ok(body.data.length >= 7);
  assert.ok(body.data.every((a) => !!a.aiLabel));
});

test('[限流] 登录接口高频请求触发 429', async () => {
  let hit429 = false;
  for (let i = 0; i < 15; i += 1) {
    const res = await api('/auth/login', { method: 'POST', body: { username: 'admin', password: 'x' } });
    if (res.status === 429) { hit429 = true; break; }
  }
  assert.ok(hit429, '连续 15 次登录请求应触发限流');
});
