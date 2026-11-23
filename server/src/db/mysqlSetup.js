'use strict';
/**
 * MySQL 自动初始化模块（幂等）。
 *
 * 职责：DB_DRIVER=mysql 时首次启动自动完成
 *   1. CREATE DATABASE（不存在时）；
 *   2. 执行 sql/schema.sql 建表（users 表不存在时）；
 *   3. 导入种子数据（users 表为空时）——与 JSON 驱动共用同一份 buildSeed()，
 *      保证两种驱动下的演示数据完全一致（答辩演示口径统一）。
 *
 * 手动入口：npm run db:init（幂等检查） / npm run db:init -- --reset（清库重建，危险）
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config');
const { buildSeed } = require('./seed');

const SCHEMA_PATH = path.join(config.serverRoot, 'sql', 'schema.sql');
// 插入顺序满足外键依赖：users/categories 先行，favorites/assets 最后
const SEED_ORDER = ['users', 'categories', 'articles', 'questions', 'favorites', 'assets'];

const toSnake = (s) => s.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);

/** 以管理员连接建立（不带库名），返回支持多语句的连接（仅初始化期使用） */
async function openAdminConn() {
  return mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true, // 仅初始化连接开启；业务连接池保持 false
    charset: 'utf8mb4',
  });
}

/** 参数化批量插入（camelCase -> snake_case），绝不拼接值 */
async function insertRows(conn, table, rows) {
  if (!Array.isArray(rows) || !rows.length) return 0;
  for (const row of rows) {
    const keys = Object.keys(row);
    const cols = keys.map((k) => `\`${toSnake(k)}\``).join(', ');
    const marks = keys.map(() => '?').join(', ');
    const vals = keys.map((k) => (row[k] === undefined ? null : row[k]));
    await conn.execute(`INSERT INTO \`${table}\` (${cols}) VALUES (${marks})`, vals);
  }
  return rows.length;
}

/** 导入全部种子数据，返回插入总行数 */
async function importSeed(conn) {
  const seed = buildSeed();
  let total = 0;
  for (const table of SEED_ORDER) {
    total += await insertRows(conn, table, seed[table]);
  }
  return total;
}

/**
 * 幂等初始化：库不存在则建库；表不存在则建表；空库则导种子。
 * @returns {{created:boolean, seeded:boolean, inserted:number}}
 */
async function ensureSchema() {
  const conn = await openAdminConn();
  try {
    await conn.query(
      'CREATE DATABASE IF NOT EXISTS `' +
        config.db.database.replace(/[`\\]/g, '') +
        '` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
    );
    await conn.query('USE `' + config.db.database + '`');

    // 检查 users 表是否已存在（通过 information_schema，避免 SHOW 语句的兼容问题）
    const [tbl] = await conn.query(
      'SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = ? AND table_name = ?',
      [config.db.database, 'users']
    );

    if (Number(tbl[0].n) === 0) {
      // 首次初始化：执行建表脚本（剔除其中的建库语句，库名以 .env 配置为准）
      const schemaSql = fs
        .readFileSync(SCHEMA_PATH, 'utf8')
        .replace(/^CREATE DATABASE[^;]+;/im, '')
        .replace(/^USE [^;]+;/im, '');
      await conn.query(schemaSql);
      const inserted = await importSeed(conn);
      return { created: true, seeded: true, inserted };
    }

    // 表已存在：仅当 users 为空时补种子，绝不覆盖已有数据
    const [users] = await conn.query('SELECT COUNT(*) AS n FROM `users`');
    if (Number(users[0].n) === 0) {
      const inserted = await importSeed(conn);
      return { created: false, seeded: true, inserted };
    }
    return { created: false, seeded: false, inserted: 0 };
  } finally {
    await conn.end();
  }
}

/**
 * 清库重建（危险操作，仅供 npm run db:init -- --reset）。
 * 会删除该库中的全部数据。
 */
async function resetDatabase() {
  const conn = await openAdminConn();
  let dbName = config.db.database;
  await conn.query('DROP DATABASE IF EXISTS `' + dbName.replace(/[`\\]/g, '') + '`');
  await conn.end();
  const result = await ensureSchema();
  return { reset: true, ...result };
}

module.exports = { ensureSchema, resetDatabase, importSeed };
