<template>
  <div>
    <h2 class="hk-page-title">合规说明</h2>
    <p class="hk-page-desc">
      医药健康内容涉及公众健康，平台在内容、素材、隐私与技术四个层面均设置了合规约束，本页汇总可核查项。
    </p>

    <el-row :gutter="16">
      <el-col v-for="s in summary" :key="s.label" :xs="12" :md="6">
        <div class="sum-card">
          <div class="sum-value">{{ s.value }}</div>
          <div class="sum-label">{{ s.label }}</div>
          <div class="sum-note">{{ s.note }}</div>
        </div>
      </el-col>
    </el-row>

    <div class="hk-card mt">
      <h3 class="sec-title">一、安全自检六项（任务 2）</h3>
      <el-table :data="securityItems" border size="small">
        <el-table-column prop="item" label="检查项" width="140" />
        <el-table-column prop="impl" label="实现方式" min-width="320" />
        <el-table-column prop="where" label="代码位置" width="260">
          <template #default="{ row }"><code>{{ row.where }}</code></template>
        </el-table-column>
        <el-table-column label="结果" width="80" align="center">
          <template #default><el-tag type="success" size="small">通过</el-tag></template>
        </el-table-column>
      </el-table>
    </div>

    <div class="hk-card mt">
      <h3 class="sec-title">二、内容与素材合规检查（任务 5）</h3>
      <el-table :data="complianceItems" border size="small">
        <el-table-column prop="item" label="检查项" width="140" />
        <el-table-column prop="method" label="检查方法" min-width="300" />
        <el-table-column prop="result" label="结论" min-width="240" />
      </el-table>
    </div>

    <div class="hk-card mt">
      <h3 class="sec-title">三、AI 使用声明（摘要）</h3>
      <el-timeline>
        <el-timeline-item
          v-for="(d, i) in aiDeclarations"
          :key="i"
          :timestamp="d.stage"
          placement="top"
          color="#16796b"
        >
          <div class="ai-item">
            <div class="ai-tool">{{ d.tool }}</div>
            <div class="ai-desc">{{ d.desc }}</div>
          </div>
        </el-timeline-item>
      </el-timeline>
      <p class="muted">完整声明见 <code>docs/07-AI使用声明.md</code> 与 <code>docs/08-通义灵码使用记录.md</code>。</p>
    </div>

    <div class="hk-card mt">
      <h3 class="sec-title">四、隐私与医学免责</h3>
      <ul class="list">
        <li><b>最小化采集</b>：仅采集用户名、昵称、可选手机号；不采集身份证、病历号、检验报告等敏感健康个人信息。</li>
        <li><b>传输与存储</b>：密码经 bcrypt 加盐哈希存储，接口永不返回密码字段；手机号对外脱敏为 138****5678。</li>
        <li><b>医学边界</b>：全部内容为健康知识科普，不提供诊断结论、处方与具体用药剂量；每篇文章与每条问答答复均附固定免责声明。</li>
        <li><b>AI 标识</b>：AIGC 图片在页面显示「AI 生成」角标；AI 语音播报标注「合成语音，仅供科普学习」。</li>
        <li><b>内容审核</b>：问答需经人工审核后展示，未通过审核的内容不对外可见。</li>
      </ul>

      <div class="hk-disclaimer">
        本文仅为健康知识科普，不能替代医生诊断与治疗，如有不适请及时就医。
        如出现胸痛、呼吸困难、意识障碍、严重出血等急症表现，请立即拨打 120。
      </div>
    </div>
  </div>
</template>

<script setup>
const summary = [
  { label: 'AI 素材标识覆盖', value: '100%', note: '7 张配图 + 1 项 TTS 全部标注' },
  { label: '免责声明覆盖', value: '100%', note: '文章详情与问答答复自动附加' },
  { label: '素材授权登记', value: '8 项', note: '含提示词、工具、授权与体积' },
  { label: '安全自检项', value: '6 / 6', note: '全部通过并有自动化用例' },
]

const securityItems = [
  { item: '参数化查询', impl: 'MySQL 驱动全部使用 ? 占位符 + execute 预编译；字段名过白名单校验，杜绝拼接', where: 'server/src/db/mysqlDriver.js' },
  { item: '敏感字段脱敏', impl: '统一白名单输出用户对象；手机号中间四位打码；passwordHash 永不出参', where: 'server/src/utils/mask.js' },
  { item: '错误信息不外泄', impl: '统一错误兜底只返回 { code, message }，堆栈仅写服务端日志', where: 'server/src/middlewares/errorHandler.js' },
  { item: '分页上限', impl: 'pageSize 硬上限 50，非法值回落默认值，防止大结果集拖垮服务', where: 'server/src/utils/paginate.js' },
  { item: '关键接口鉴权', impl: 'JWT 校验 + 角色守卫（admin / editor），写操作全部受保护', where: 'server/src/middlewares/auth.js' },
  { item: '基础限流', impl: 'IP 滑动窗口：全局 120 次/分钟，登录 10 次/分钟，超限返回 429', where: 'server/src/middlewares/rateLimit.js' },
]

const complianceItems = [
  { item: 'SQL 注入', method: '以 keyword=\' OR 1=1 -- 等恶意参数实测', result: '参数化查询 + 白名单，接口正常返回 200，无报错信息外泄' },
  { item: 'XSS', method: '在文章标题提交 <script>alert(1)<\/script>', result: '服务端全局转义，返回内容不含可执行标签；前端禁用 v-html' },
  { item: '越权访问', method: '使用普通用户 token 请求 /stats/overview', result: '返回 403（40301），路由守卫二次拦截' },
  { item: '敏感信息', method: '检查登录响应与 LocalStorage', result: '响应无 passwordHash；本地仅存 token 与脱敏后的用户信息' },
  { item: 'AI 素材标识', method: '逐页检查配图角标', result: '全部配图右下角显示「AI 生成」；TTS 显示合成语音提示' },
  { item: '开源引用声明', method: '核对 package.json 依赖', result: '均为 MIT / Apache-2.0 等宽松许可，清单见素材授权文档' },
  { item: '接口限流', method: '连续 15 次登录请求', result: '第 11 次起返回 429 并带 Retry-After 头' },
  { item: '移动端兼容性', method: 'H5 与微信小程序两端构建运行', result: 'uni-app 条件编译适配，两端均可正常渲染' },
]

const aiDeclarations = [
  { stage: '任务 1 · 需求与设计', tool: '通义灵码 / WorkBuddy', desc: '辅助拆解功能模块与生成接口草案，最终表结构与接口由人工确认并写入《系统契约》。' },
  { stage: '任务 2 · 后端实现', tool: '通义灵码 / WorkBuddy', desc: '生成分层骨架与中间件代码，人工补齐业务规则、六项安全自检与自动化测试。' },
  { stage: '任务 3 · 前端实现', tool: '通义灵码 / WorkBuddy', desc: '生成页面骨架与组件，人工调整设计令牌、错误处理与响应式布局。' },
  { stage: '任务 4 · AIGC 素材', tool: 'WorkBuddy ImageGen', desc: '7 张科普插画由文生图生成，经人工筛选、压缩为 WebP，并逐条登记提示词与授权。' },
  { stage: '任务 5 · 审查测试', tool: '人工 + 自动化脚本', desc: '安全用例、构建验证与合规检查由人工执行，AI 仅辅助生成测试用例草稿。' },
]
</script>

<style scoped>
.sum-card {
  background: #fff;
  border-radius: var(--hk-radius);
  box-shadow: var(--hk-shadow);
  padding: 18px;
  margin-bottom: 16px;
  border-top: 3px solid var(--hk-primary);
}
.sum-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--hk-primary);
}
.sum-label {
  font-size: 13px;
  margin: 6px 0 2px;
}
.sum-note {
  font-size: 12px;
  color: #9aa8a5;
}
.mt {
  margin-top: 16px;
}
.sec-title {
  margin: 0 0 14px;
  font-size: 15px;
}
.list {
  margin: 0;
  padding-left: 20px;
  color: var(--hk-text-sub);
  font-size: 13px;
  line-height: 2.1;
}
.ai-item {
  background: #f8fbfa;
  padding: 10px 12px;
  border-radius: 8px;
}
.ai-tool {
  font-weight: 600;
  font-size: 13px;
  color: var(--hk-primary);
  margin-bottom: 4px;
}
.ai-desc {
  font-size: 13px;
  color: var(--hk-text-sub);
  line-height: 1.7;
}
.muted {
  font-size: 12px;
  color: #9aa8a5;
}
code {
  background: #f2f7f6;
  padding: 1px 6px;
  border-radius: 4px;
  color: #16796b;
  font-size: 12px;
}
</style>
