'use strict';
/**
 * JSON 文件驱动（默认）：零外部依赖、开箱即用。
 * 数据持久化到 server/data/db.json；首次启动自动写入种子数据。
 * 说明：本驱动面向单机演示与小规模教学场景，通过字段白名单与类型转换
 *       保证与 mysql 驱动一致的调用语义（不使用字符串拼 SQL，故无注入面）。
 */
const fs = require('fs');
const path = require('path');
const config = require('../config');
const { buildSeed } = require('./seed');

const DATA_FILE = process.env.DB_DATA_FILE
  ? path.resolve(process.env.DB_DATA_FILE)
  : config.db.dataFile;

const TABLES = ['users', 'categories', 'articles', 'questions', 'favorites', 'assets'];
let db = {};
let seq = {};

function now() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function persist() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const payload = { ...db, __seq: seq };
  fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), 'utf8');
}

function init() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      seq = raw.__seq || {};
      delete raw.__seq;
      db = raw;
    } catch (e) {
      db = buildSeed();
    }
  } else {
    db = buildSeed();
  }
  for (const t of TABLES) {
    if (!Array.isArray(db[t])) db[t] = [];
    if (!Number.isFinite(seq[t])) {
      seq[t] = db[t].reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
    }
  }
  persist();
  return Promise.resolve();
}

function assertTable(table) {
  if (!TABLES.includes(table)) throw new Error(`非法数据表: ${table}`);
  return db[table];
}

const same = (a, b) => String(a) === String(b);

function matches(row, where = {}) {
  return Object.entries(where).every(([k, v]) => {
    if (v === undefined || v === null || v === '') return true;
    if (Array.isArray(v)) return v.some((x) => same(row[k], x));
    return same(row[k], v);
  });
}

function applyQuery(rows, opts = {}) {
  let out = rows.slice();
  if (opts.where) out = out.filter((r) => matches(r, opts.where));
  const kw = opts.like && opts.like.keyword ? String(opts.like.keyword).trim().toLowerCase() : '';
  if (kw && Array.isArray(opts.like.fields)) {
    out = out.filter((r) =>
      opts.like.fields.some((f) => String(r[f] || '').toLowerCase().includes(kw))
    );
  }
  if (opts.order && opts.order.field) {
    const { field, dir = 'desc' } = opts.order;
    out.sort((a, b) => {
      const av = a[field] == null ? '' : a[field];
      const bv = b[field] == null ? '' : b[field];
      if (av === bv) return 0;
      const r = av > bv ? 1 : -1;
      return dir === 'asc' ? r : -r;
    });
  }
  return out;
}

async function list(table, opts = {}) {
  const rows = applyQuery(assertTable(table), opts);
  const total = rows.length;
  let data = rows;
  if (opts.page) {
    const page = Math.max(1, Number(opts.page) || 1);
    const pageSize = Math.max(1, Number(opts.pageSize) || 10);
    const offset = (page - 1) * pageSize;
    data = rows.slice(offset, offset + pageSize);
  }
  return { rows: data.map((r) => ({ ...r })), total };
}

async function get(table, id) {
  const row = assertTable(table).find((r) => same(r.id, id));
  return row ? { ...row } : null;
}

async function findOne(table, where) {
  const row = assertTable(table).find((r) => matches(r, where));
  return row ? { ...row } : null;
}

async function create(table, data) {
  assertTable(table);
  const ts = now();
  const row = {
    id: ++seq[table],
    createdAt: ts,
    updatedAt: ts,
    ...data,
  };
  db[table].push(row);
  persist();
  return { ...row };
}

async function update(table, id, patch) {
  const rows = assertTable(table);
  const idx = rows.findIndex((r) => same(r.id, id));
  if (idx === -1) return null;
  rows[idx] = { ...rows[idx], ...patch, id: rows[idx].id, updatedAt: now() };
  persist();
  return { ...rows[idx] };
}

async function remove(table, id) {
  const rows = assertTable(table);
  const idx = rows.findIndex((r) => same(r.id, id));
  if (idx === -1) return false;
  rows.splice(idx, 1);
  persist();
  return true;
}

async function count(table, where) {
  return assertTable(table).filter((r) => matches(r, where)).length;
}

async function increment(table, id, field, delta = 1) {
  const rows = assertTable(table);
  const row = rows.find((r) => same(r.id, id));
  if (!row) return null;
  row[field] = (Number(row[field]) || 0) + delta;
  persist();
  return { ...row };
}

async function query() {
  throw new Error('json 驱动不支持原生 SQL 查询，请设置 DB_DRIVER=mysql');
}

module.exports = { init, list, get, findOne, create, update, remove, count, increment, query, DATA_FILE };
