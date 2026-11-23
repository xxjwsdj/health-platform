'use strict';
/**
 * MySQL 驱动（可选，DB_DRIVER=mysql 时启用）。
 * 安全自检项 1：全部使用 mysql2 的占位符（?）+ execute/query 参数化，绝不拼接用户输入。
 * 字段命名映射：JS 层 camelCase <-> 数据库 snake_case。
 */
const mysql = require('mysql2/promise');
const config = require('../config');

const TABLES = ['users', 'categories', 'articles', 'questions', 'favorites', 'assets'];
let pool = null;

const toSnake = (s) => s.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

function assertTable(table) {
  if (!TABLES.includes(table)) throw new Error(`非法数据表: ${table}`);
  return table;
}
function assertIdent(name) {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) throw new Error(`非法标识符: ${name}`);
  return name;
}

const rowToJs = (row) => {
  if (!row) return null;
  const out = {};
  for (const k of Object.keys(row)) out[toCamel(k)] = row[k];
  return out;
};

function buildWhere(where = {}) {
  const conds = [];
  const params = [];
  for (const [key, val] of Object.entries(where)) {
    if (val === undefined || val === null || val === '') continue;
    const col = assertIdent(toSnake(key));
    if (Array.isArray(val)) {
      if (!val.length) {
        conds.push('1 = 0');
        continue;
      }
      conds.push(`\`${col}\` IN (${val.map(() => '?').join(', ')})`);
      params.push(...val);
    } else {
      conds.push(`\`${col}\` = ?`);
      params.push(val);
    }
  }
  return { sql: conds.length ? ` WHERE ${conds.join(' AND ')}` : '', params };
}

async function init() {
  // 首次启动自动建库建表并导入种子数据（幂等，不覆盖已有数据）
  const setup = require('./mysqlSetup');
  const result = await setup.ensureSchema();
  if (result.seeded) {
    console.log(`[db] 已初始化 MySQL 数据库并导入种子数据 ${result.inserted} 行`);
  }
  pool = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    waitForConnections: true,
    connectionLimit: config.db.connectionLimit,
    charset: 'utf8mb4',
    dateStrings: true,
  });
  await pool.query('SELECT 1');
  return true;
}

async function list(table, opts = {}) {
  assertTable(table);
  const w = buildWhere(opts.where);
  const params = [...w.params];
  let whereSql = w.sql;

  const kw = opts.like && opts.like.keyword ? String(opts.like.keyword).trim() : '';
  if (kw && Array.isArray(opts.like.fields) && opts.like.fields.length) {
    const cols = opts.like.fields.map((f) => `\`${assertIdent(toSnake(f))}\``);
    const likeSql = cols.map((c) => `${c} LIKE ?`).join(' OR ');
    whereSql += `${whereSql ? ' AND' : ' WHERE'} (${likeSql})`;
    cols.forEach(() => params.push(`%${kw}%`));
  }

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM \`${assertTable(table)}\`${whereSql}`,
    params
  );
  const total = Number(countRows[0].total || 0);

  let sql = `SELECT * FROM \`${assertTable(table)}\`${whereSql}`;
  if (opts.order && opts.order.field) {
    const dir = String(opts.order.dir).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    sql += ` ORDER BY \`${assertIdent(toSnake(opts.order.field))}\` ${dir}`;
  }
  if (opts.page) {
    // 已由 paginate 归一化为整数，此处直接内插，避免 MySQL 对 LIMIT ? 的兼容问题
    const limit = Math.max(1, Math.min(50, Number(opts.pageSize) || 10));
    const offset = Math.max(0, (Math.max(1, Number(opts.page) || 1) - 1) * limit);
    sql += ` LIMIT ${limit} OFFSET ${offset}`;
  }

  const [rows] = await pool.execute(sql, params);
  return { rows: rows.map(rowToJs), total };
}

async function get(table, id) {
  assertTable(table);
  const [rows] = await pool.execute(`SELECT * FROM \`${table}\` WHERE id = ? LIMIT 1`, [id]);
  return rowToJs(rows[0]) || null;
}

async function findOne(table, where) {
  const { sql, params } = buildWhere(where);
  const [rows] = await pool.execute(`SELECT * FROM \`${assertTable(table)}\`${sql} LIMIT 1`, params);
  return rowToJs(rows[0]) || null;
}

async function create(table, data) {
  assertTable(table);
  const cols = [];
  const vals = [];
  for (const [k, v] of Object.entries(data)) {
    cols.push(`\`${assertIdent(toSnake(k))}\``);
    vals.push(v === undefined ? null : v);
  }
  const placeholders = cols.map(() => '?').join(', ');
  const [res] = await pool.execute(
    `INSERT INTO \`${table}\` (${cols.join(', ')}) VALUES (${placeholders})`,
    vals
  );
  return get(table, res.insertId);
}

async function update(table, id, patch) {
  assertTable(table);
  const sets = [];
  const vals = [];
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'id') continue;
    sets.push(`\`${assertIdent(toSnake(k))}\` = ?`);
    vals.push(v === undefined ? null : v);
  }
  if (!sets.length) return get(table, id);
  vals.push(id);
  await pool.execute(`UPDATE \`${table}\` SET ${sets.join(', ')} WHERE id = ?`, vals);
  return get(table, id);
}

async function remove(table, id) {
  assertTable(table);
  const [res] = await pool.execute(`DELETE FROM \`${table}\` WHERE id = ?`, [id]);
  return res.affectedRows > 0;
}

async function count(table, where) {
  const { sql, params } = buildWhere(where);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS total FROM \`${assertTable(table)}\`${sql}`, params);
  return Number(rows[0].total || 0);
}

async function increment(table, id, field, delta = 1) {
  assertTable(table);
  await pool.execute(
    `UPDATE \`${table}\` SET \`${assertIdent(toSnake(field))}\` = \`${assertIdent(toSnake(field))}\` + ? WHERE id = ?`,
    [delta, id]
  );
  return get(table, id);
}

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = { init, list, get, findOne, create, update, remove, count, increment, query };
