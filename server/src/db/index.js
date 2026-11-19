'use strict';
/**
 * 数据访问层统一入口。
 * 通过 DB_DRIVER 在 json（默认，零依赖）与 mysql（参数化 SQL）之间切换；
 * 两种驱动对外暴露完全相同的 Promise 接口，service 层无需感知底层实现。
 *
 * 统一接口：
 *   init()                       初始化（json: 建库文件/种子；mysql: 建连接池）
 *   list(table, opts)            -> { rows, total }
 *   get(table, id)               -> row | null
 *   findOne(table, where)        -> row | null
 *   create(table, data)          -> row
 *   update(table, id, patch)     -> row | null
 *   remove(table, id)            -> boolean
 *   count(table, where)          -> number
 *   increment(table, id, field, delta) -> row | null
 *   query(sql, params)           mysql 专用（json 模式抛错）
 *
 * opts: { where, like:{fields,keyword}, page, pageSize, order:{field,dir} }
 */
const config = require('../config');

const TABLES = ['users', 'categories', 'articles', 'questions', 'favorites', 'assets'];

const driver = config.db.driver === 'mysql' ? require('./mysqlDriver') : require('./jsonStore');

module.exports = { ...driver, TABLES };
