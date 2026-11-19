# server · Express 分层后端

## 启动

```bash
npm install
cp .env.example .env   # Windows: copy .env.example .env
npm start              # http://localhost:3000
```

默认 `DB_DRIVER=json`：数据落在 `server/data/db.json`，首次启动自动写入种子数据，**无需安装 MySQL**。

切换 MySQL：

```bash
mysql -u root -p < sql/schema.sql
# .env 中设置 DB_DRIVER=mysql 及 DB_HOST / DB_USER / DB_PASSWORD / DB_NAME
```

## 分层结构

```
src/
├── app.js                 Express 应用装配（CORS / 限流 / XSS / 静态资源 / 路由）
├── routes.js              /api/v1 路由汇总 + 健康检查
├── config/                环境配置
├── db/
│   ├── index.js           驱动选择（json / mysql），对外统一 Promise 接口
│   ├── jsonStore.js       零依赖文件驱动（默认）
│   ├── mysqlDriver.js     mysql2 参数化驱动
│   └── seed.js            种子数据（3 用户 / 6 分类 / 8 文章 / 4 问答 / 8 素材）
├── middlewares/
│   ├── auth.js            JWT 鉴权 + 角色校验 + 可选鉴权
│   ├── rateLimit.js       滑动窗口限流（全局 120/min，登录 10/min）
│   ├── errorHandler.js    统一错误兜底（不外泄堆栈/SQL）
│   ├── validate.js        必填 / 长度 / 枚举校验 + 路径 ID 解析
│   └── sanitize.js        全局 XSS 输入净化
├── modules/<模块>/        routes → controller → service 三层
└── utils/                 response / errors / paginate / mask / sanitize / constants
```

## 六项安全自检落地位置

| # | 要求 | 代码位置 |
|---|---|---|
| 1 | 参数化查询全覆盖 | `db/mysqlDriver.js` 全部 `?` 占位 + `execute()`；字段名过 `assertIdent` 白名单 |
| 2 | 敏感字段脱敏 | `utils/mask.js` 白名单输出 + `maskPhone` |
| 3 | 错误信息不外泄 | `middlewares/errorHandler.js` 只回 `{code,message}` |
| 4 | 分页上限 | `utils/paginate.js` `MAX_PAGE_SIZE=50` |
| 5 | 关键接口鉴权 | `middlewares/auth.js` + 各 `*.routes.js` 的 `requireRole` |
| 6 | 基础限流 | `middlewares/rateLimit.js` |

## 测试

```bash
npm test
```

测试使用独立临时数据文件（`os.tmpdir()`），不会污染开发数据。
