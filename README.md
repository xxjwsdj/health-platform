# 康知 HealthKnow · 医药健康科普平台

> 《网页前端技术综合大作业考核》综合实战作品 ｜ 选题方向：**医药健康科普平台**
> 面向公众的健康知识科普与问答，技术要点覆盖 **文章管理 / AI 配音 / 多端适配**。
> AIGC 驱动的跨平台交互应用：Express 后端 + Vue 3 管理端 + uni-app 移动端。

---

## 一、一眼看懂

| 端 | 目录 | 技术栈 | 启动命令 |
|---|---|---|---|
| 后端服务 | `server/` | Express 4 + JWT + mysql2(可选) | `npm install && npm start` |
| PC 管理端 | `admin/` | Vue 3 + Vite + Element Plus + Pinia + ECharts | `npm install && npm run dev` |
| 移动端 | `mobile/` | uni-app（Vue 3） | HBuilderX 运行 / `npm run dev:h5` |

**推荐启动顺序**：先启后端（默认 `http://localhost:3000`），再启 PC 端与移动端，两端共用同一套 `/api/v1` 接口。

```bash
# 1) 后端
cd server && npm install && npm start

# 2) PC 管理端（另开终端）
cd admin && npm install && npm run dev        # http://localhost:5173

# 3) 移动端 H5（另开终端）
cd mobile && npm install && npm run dev:h5    # http://localhost:5174
```

> **数据层（双驱动，同一套 service 代码）**
> - **MySQL 8（课程主线，推荐）**：复制 `server/.env.example` 为 `.env`，设置 `DB_DRIVER=mysql` 与连接参数后 `npm start`。
>   **首次启动自动完成**：建库 `health_know` → 执行 `sql/schema.sql` 建 6 表 + 1 视图 → 导入全部演示数据（3 账号 / 6 分类 / 8 文章 / 4 问答 / 3 收藏 / 8 素材）。
>   手动初始化：`npm run db:init`（幂等）／`npm run db:init -- --reset`（清库重建）。
> - **JSON 文件驱动（降级方案）**：未装 MySQL 时设 `DB_DRIVER=json`，零依赖直接运行，数据落 `server/data/db.json`。
>   两种驱动的种子数据共用同一份 `src/db/seed.js`，演示口径完全一致。

### 默认账号（种子数据）

| 角色 | 用户名 | 密码 | 可访问 |
|---|---|---|---|
| 管理员 | `admin` | `Admin@123` | PC 管理端全部功能 |
| 编辑 | `editor` | `Editor@123` | PC 管理端（除用户管理） |
| 普通用户 | `user` | `User@123` | 移动端、问答、收藏 |

---

## 二、目录结构

```
health-platform/
├── .lingma/rules/project-rules.md   # 两端共用的统一开发规范（命名/样式/错误处理）
├── .gitignore
├── README.md                        # 本文件
├── assets/                          # AIGC 素材（图片 WebP / 音频说明）
│   ├── images/                      # AI 生成封面与插画（统一风格）
│   └── audio/                       # AI 配音说明（实时 TTS，无音频文件）
├── docs/                            # 全部实验报告与文档
│   ├── 00-系统契约.md               # ★ 三端单一事实来源：数据模型 + 接口 + 错误码
│   ├── 01-需求与设计说明书.md
│   ├── 02-接口文档.md
│   ├── 03-接口自测报告.md
│   ├── 04-测试报告.md
│   ├── 05-安全合规检查清单.md
│   ├── 06-素材来源与授权清单.md
│   ├── 07-AI使用声明.md
│   ├── 08-通义灵码使用记录.md
│   ├── 09-部署与答辩说明.md
│   └── prompts.md                   # AIGC 提示词台账
├── server/                          # Express 分层后端
│   ├── sql/schema.sql               # MySQL 建表 SQL + 视图
│   ├── src/
│   │   ├── config/                  # 环境配置
│   │   ├── db/                      # 双驱动（json / mysql）+ 种子数据
│   │   ├── middlewares/             # 鉴权 / 限流 / 错误兜底 / XSS 过滤 / 校验
│   │   ├── modules/                 # 7 个业务模块，routes→controller→service
│   │   └── utils/                   # 响应 / 错误码 / 分页 / 脱敏
│   └── tests/                       # 接口自动化测试
├── admin/                           # Vue 3 + Element Plus PC 管理端
└── mobile/                          # uni-app 移动端（H5 / 小程序 / App）
```

---

## 三、交付物对照（考核要求）

| 考核要求 | 对应文件 |
|---|---|
| 任务0 分组选题与角色分工 | `docs/01-需求与设计说明书.md` §分工与进度 |
| 任务1 需求与设计说明书、Git 仓库与分支规范 | `docs/01-…md`、本仓库 `.git`、`README.md` §五 |
| 任务2 Express 后端 + 六项自测 + 接口文档 | `server/`、`docs/02-接口文档.md`、`docs/03-接口自测报告.md` |
| 任务3 PC 端 + 移动端 + 统一规范 | `admin/`、`mobile/`、`.lingma/rules/` |
| 任务4 AIGC 素材与提示词台账 | `assets/`、`docs/prompts.md`、`docs/06-素材来源与授权清单.md` |
| 任务5 安全清单 / 测试报告 / AI 使用声明 | `docs/05-…md`、`docs/04-…md`、`docs/07-…md` |
| 任务6 打包部署与答辩 | `docs/09-部署与答辩说明.md`、`npm run build` 产物 |
| 四、通义灵码使用记录 | `docs/08-通义灵码使用记录.md` |

---

## 四、Git 规范（任务1 步骤3）

```
main            可发布版本（已打 tag：v1.0.0、v1.0.1）
└── develop     集成分支
    ├── feature-article    文章模块
    ├── feature-qa         问答模块
    ├── feature-admin-ui   管理端页面
    └── fix-xxx            缺陷修复
```

提交信息格式：`<type>: <简短描述>`

| type | 用途 |
|---|---|
| `feat` | 新功能 |
| `fix` | 缺陷修复 |
| `docs` | 文档 |
| `test` | 测试 |
| `refactor` | 重构 |
| `chore` | 构建/依赖 |

示例：`feat: 新增文章列表分页接口`、`fix: 修复 pageSize 越界`、`docs: 补充接口文档`。

---

## 五、合规与免责（重要）

1. **医学合规**：全站内容定位为健康知识科普，所有文章详情与问答答复均展示免责声明「本文仅为健康知识科普，不能替代医生诊断与治疗，如有不适请及时就医。」，不提供诊断、处方与用药剂量建议。
2. **AI 素材标识**：所有 AIGC 生成的图片在页面上有可见「AI 生成」角标，并在 `docs/06-素材来源与授权清单.md` 逐条登记来源、工具、提示词、种子与授权情况。
3. **AI 配音**：使用浏览器内置 Web Speech API 实时合成，不引入第三方音频素材，规避版权风险。
4. **隐私**：不采集身份证、病历号等敏感个人信息；接口返回的手机号脱敏，`password_hash` 永不出参。
5. **开源引用**：所用第三方依赖及许可证见 `docs/06-素材来源与授权清单.md` §三。

---

## 六、快速验证

```bash
# 后端接口自测（安全六项 + 业务用例）
cd server && npm test

# PC 端生产构建
cd admin && npm run build && npm run preview

# 移动端 H5 构建
cd mobile && npm run build:h5
```

健康检查：`GET http://localhost:3000/api/v1/health` → `{"code":0,"message":"ok","data":{"status":"ok"}}`
