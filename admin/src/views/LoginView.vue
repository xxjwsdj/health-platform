<template>
  <div class="login-page">
    <!-- 左侧品牌区 -->
    <section class="brand-panel">
      <div class="brand-inner">
        <div class="brand-title">
          <span class="logo">🩺</span>
          <div>
            <h1>康知 HealthKnow</h1>
            <p>医药健康科普平台 · 内容管理系统</p>
          </div>
        </div>

        <div class="poster">
          <img :src="poster" alt="医药健康科普平台插画" />
          <span class="hk-ai-badge">AI 生成 · 仅作示意</span>
        </div>

        <ul class="highlights">
          <li>📄 科普文章全生命周期管理（草稿 / 发布 / 下架）</li>
          <li>💬 健康问答审核，答复自动附带合规免责声明</li>
          <li>🎨 AIGC 素材登记与授权溯源，逐条可查</li>
          <li>🔐 JWT 鉴权 + 角色权限 + 限流 + 参数化查询</li>
        </ul>

        <p class="brand-foot">
          本平台内容仅为健康知识科普，不能替代医生诊断与治疗。
        </p>
      </div>
    </section>

    <!-- 右侧登录表单 -->
    <section class="form-panel">
      <div class="form-card">
        <h2>欢迎回来</h2>
        <p class="sub">请使用管理员或编辑账号登录</p>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          size="large"
          @keyup.enter="onSubmit"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" :prefix-icon="User" clearable />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>

          <el-button
            type="primary"
            class="submit"
            :loading="loading"
            @click="onSubmit"
          >
            {{ loading ? '登录中…' : '登 录' }}
          </el-button>
        </el-form>

        <el-divider>演示账号</el-divider>
        <div class="demo-accounts">
          <div
            v-for="acc in demoAccounts"
            :key="acc.username"
            class="demo-item"
            @click="fillDemo(acc)"
          >
            <el-tag size="small" :type="acc.type">{{ acc.label }}</el-tag>
            <span>{{ acc.username }} / {{ acc.password }}</span>
          </div>
        </div>

        <p class="notice">
          普通用户请在移动端登录使用。本系统仅采集账号与昵称，不收集任何敏感健康个人信息。
        </p>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const poster = '/assets/images/banner-home.webp'

const formRef = ref()
const loading = ref(false)
const form = reactive({ username: 'admin', password: 'Admin@123' })

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
}

const demoAccounts = [
  { label: '管理员', username: 'admin', password: 'Admin@123', type: 'danger' },
  { label: '编辑', username: 'editor', password: 'Editor@123', type: 'warning' },
]

function fillDemo(acc) {
  form.username = acc.username
  form.password = acc.password
}

async function onSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const user = await userStore.login({ username: form.username, password: form.password })
    if (!['admin', 'editor'].includes(user.role)) {
      ElMessage.warning('该账号为普通用户，请使用移动端访问')
    }
    ElMessage.success(`欢迎回来，${user.nickname}`)
    router.replace(route.query.redirect || '/dashboard')
  } catch (e) {
    /* 错误提示已由响应拦截器统一处理 */
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  display: flex;
  height: 100vh;
  background: var(--hk-bg);
}

.brand-panel {
  flex: 1.15;
  background: linear-gradient(150deg, #0f3e37 0%, #16796b 55%, #1f9b86 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px;
  overflow: hidden;
}

.brand-inner {
  max-width: 520px;
  width: 100%;
}

.brand-title {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
}

.logo {
  font-size: 34px;
}

.brand-title h1 {
  margin: 0;
  font-size: 26px;
  letter-spacing: 1px;
}

.brand-title p {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.72);
}

.poster {
  position: relative;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.28);
}

.poster img {
  display: block;
  width: 100%;
  height: 260px;
  object-fit: cover;
}

.highlights {
  list-style: none;
  padding: 0;
  margin: 26px 0 0;
  display: grid;
  gap: 12px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.brand-foot {
  margin-top: 28px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.55);
  line-height: 1.7;
}

.form-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
}

.form-card {
  width: 100%;
  max-width: 380px;
}

.form-card h2 {
  margin: 0;
  font-size: 26px;
}

.sub {
  margin: 8px 0 26px;
  color: var(--hk-text-sub);
  font-size: 13px;
}

.submit {
  width: 100%;
  height: 46px;
  margin-top: 6px;
  font-size: 15px;
  letter-spacing: 4px;
}

.demo-accounts {
  display: grid;
  gap: 8px;
}

.demo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border: 1px dashed var(--hk-border);
  border-radius: 8px;
  font-size: 13px;
  color: var(--hk-text-sub);
  cursor: pointer;
  transition: all 0.15s;
}

.demo-item:hover {
  border-color: var(--hk-primary);
  background: var(--hk-primary-light);
  color: var(--hk-primary);
}

.notice {
  margin-top: 22px;
  font-size: 12px;
  color: #9aa8a5;
  line-height: 1.7;
}

@media (max-width: 900px) {
  .brand-panel {
    display: none;
  }
}
</style>
