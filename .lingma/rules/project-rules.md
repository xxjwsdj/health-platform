# 康知 HealthKnow · 统一开发规范（.lingma/rules）

> 本文件由 PC 管理端（`admin/`）与移动端（`mobile/`）**共用同一份**，用于保证命名、样式、错误处理口径一致。
> 后端 `server/` 同样遵守其中的接口与错误码约定。
> AI 辅助编码（通义灵码 / WorkBuddy）生成代码前必须先加载本规范。

---

## 1. 技术栈与版本

| 端 | 技术 |
|---|---|
| 后端 | Node.js 18+、Express 4、jsonwebtoken、bcryptjs、mysql2（可选驱动） |
| PC 管理端 | Vue 3（Composition API + `<script setup>`）、Vite 5、Element Plus、vue-router 4、Pinia、Axios、ECharts |
| 移动端 | uni-app（Vue 3 版）、H5 / 微信小程序 / App 多端 |

## 2. 命名规范

- **组件文件**：PascalCase，如 `ArticleCard.vue`、`StatCard.vue`。
- **页面文件**：小写短横线，如 `article-list.vue`、`article-detail.vue`。
- **变量 / 函数**：camelCase；常量 `UPPER_SNAKE_CASE`；布尔值以 `is/has/can` 开头。
- **CSS 类名**：BEM 简化版 `.hk-article-card__title--active`，全局前缀统一 `hk-`（HealthKnow）。
- **接口**：RESTful，资源名复数，统一前缀 `/api/v1`，路径全部小写 + 短横线。
- **Git 分支**：`main`（可发布）/ `develop`（集成）/ `feature-xxx`（功能）/ `fix-xxx`。
- **提交信息**：`feat: 新增文章列表接口`、`fix: 修复分页越界`、`docs: 补充接口文档`、`test: 增加鉴权用例`。

## 3. 目录规范

```
src/
├── api/          接口封装，一个业务域一个文件
├── components/   可复用组件（无业务状态）
├── views|pages/  页面组件
├── router|pages.json  路由配置
├── stores/       全局状态（Pinia）
├── utils/        工具函数（request、format、constants）
└── assets/       静态资源
```

## 4. 样式规范（视觉统一）

| Token | 值 | 用途 |
|---|---|---|
| `--hk-primary` | `#16796b` | 主色（医疗青绿） |
| `--hk-primary-light` | `#e6f4f1` | 主色浅底 |
| `--hk-accent` | `#2f8fd8` | 辅助蓝 |
| `--hk-warn` | `#e8833a` | 警示橙 |
| `--hk-danger` | `#d9534f` | 危险（仅删除/驳回） |
| `--hk-text` | `#1f2d2b` | 正文 |
| `--hk-text-sub` | `#6b7c79` | 次要文字 |
| `--hk-bg` | `#f5f8f7` | 页面背景 |
| `--hk-radius` | `12px` | 卡片圆角 |
| `--hk-shadow` | `0 6px 20px rgba(22,121,107,.08)` | 卡片阴影 |

- PC 端最小宽度 1280px 适配；移动端用 `rpx` / `rem`，基准 750rpx。
- **适老化**：移动端正文字号不小于 30rpx，主要按钮点击区域 ≥ 88rpx × 88rpx。
- 所有 AIGC 图片必须在图片角落或图注显示「AI 生成」角标，不得省略。

## 5. 接口与错误处理口径（强制一致）

1. 所有请求统一走 `utils/request` 封装；`baseURL` 由环境变量注入（PC：`VITE_API_BASE`，移动端：`VITE_API_BASE`）。
2. 请求自动携带 `Authorization: Bearer <token>`；token 统一存 `localStorage`（PC）/ `uni.setStorageSync`（移动端），键名统一 `hk_token`。
3. 响应拦截器统一判断 `code`：
   - `code === 0` → 返回 `data`；
   - `40101` → 清除 token 并跳转登录页；
   - 其他 → **统一 toast 展示 `message`**，业务组件不得自行拼装错误文案。
4. 分页参数统一 `{ page, pageSize }`，`pageSize` 上限 50。
5. 列表统一返回 `{ list, meta }` 或后端 `data + meta`，前端统一映射为 `{ list, total }`。
6. 加载态、空态、错误态三态必须齐全，禁止白屏。

## 6. 安全与合规编码要求

- 禁止 `v-html` 渲染用户/接口内容；确需富文本时先经 `utils/sanitize` 白名单过滤。
- 禁止把 `password`、`token` 写进日志或 URL。
- 前端不信任接口返回的 `role` 做权限判断以外的任何提权操作；管理端路由守卫校验 `role`。
- 医学内容页面必须保留免责声明：「本文仅为健康知识科普，不能替代医生诊断与治疗，如有不适请及时就医。」
- 不得采集与功能无关的个人健康数据；问答内容不收集身份证、病历号等敏感信息。

## 7. AI 辅助编码规则

- 生成代码前先引用本规范文件；生成后人工核对：依赖版本、接口字段、错误码、AI 素材标识。
- 每个 AI 生成模块必须有一次可复现的验证命令（接口用 `npm test`，前端用 `npm run build`）。
- 提示词原文、评价与人工修改记录写入 `docs/prompts.md` 与《通义灵码使用记录》。
