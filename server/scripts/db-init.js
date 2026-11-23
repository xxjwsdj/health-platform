#!/usr/bin/env node
'use strict';
/**
 * MySQL 初始化命令行入口。
 *   npm run db:init            幂等检查：缺库建库、缺表建表、空库导种子
 *   npm run db:init -- --reset 清空并重建数据库（会删除该库全部数据）
 */
const { ensureSchema, resetDatabase } = require('../src/db/mysqlSetup');

(async () => {
  const reset = process.argv.includes('--reset');
  try {
    if (reset) {
      console.warn('⚠️  即将 DROP 数据库并重建，该库所有数据将被删除 ...');
    }
    const r = reset ? await resetDatabase() : await ensureSchema();
    console.log(
      `[db:init] 完成：${r.reset ? '已清库重建，' : ''}建表=${r.created ? '新建' : '已存在'}，` +
        `种子=${r.seeded ? `导入 ${r.inserted} 行` : '已有数据，跳过'}`
    );
  } catch (e) {
    console.error('[db:init] 失败:', e.message);
    console.error('请确认 MySQL 已启动、.env 中 DB_USER/DB_PASSWORD 正确');
    process.exit(1);
  }
})();
