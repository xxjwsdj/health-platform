<template>
  <el-container class="layout">
    <el-aside :width="collapsed ? '64px' : '220px'" class="aside">
      <div class="brand">
        <span class="logo">🩺</span>
        <span v-show="!collapsed" class="brand-text">
          康知 HealthKnow
          <small>内容管理端</small>
        </span>
      </div>

      <el-menu
        :default-active="activeMenu"
        :collapse="collapsed"
        :collapse-transition="false"
        router
        class="menu"
      >
        <el-menu-item
          v-for="item in visibleMenus"
          :key="item.name"
          :index="'/' + item.path"
        >
          <el-icon><component :is="item.meta.icon" /></el-icon>
          <template #title>{{ item.meta.title }}</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="collapsed = !collapsed">
            <Fold v-if="!collapsed" />
            <Expand v-else />
          </el-icon>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ route.meta.title }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="header-right">
          <el-tag type="success" effect="plain" size="small">
            <el-icon><MagicStick /></el-icon>
            AIGC 素材已标识
          </el-tag>
          <el-dropdown @command="onCommand">
            <span class="user-chip">
              <el-avatar :size="28">{{ avatarText }}</el-avatar>
              <span class="user-name">{{ userStore.displayName }}</span>
              <el-tag size="small" :type="roleTagType">{{ roleLabel }}</el-tag>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">当前账号：{{ userStore.user?.username }}</el-dropdown-item>
                <el-dropdown-item command="docs" divided>接口文档说明</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { menuRoutes } from '@/router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const collapsed = ref(false)

const activeMenu = computed(() => route.path)

const visibleMenus = computed(() =>
  menuRoutes.filter((m) => !m.meta.roles || m.meta.roles.includes(userStore.role))
)

const avatarText = computed(() => (userStore.displayName || 'U').slice(0, 1))
const roleLabel = computed(() => ({ admin: '管理员', editor: '编辑', user: '用户' }[userStore.role] || '访客'))
const roleTagType = computed(() => ({ admin: 'danger', editor: 'warning', user: 'info' }[userStore.role] || 'info'))

function onCommand(cmd) {
  if (cmd === 'logout') {
    ElMessageBox.confirm('确定退出登录吗？', '提示', { type: 'warning' })
      .then(() => {
        userStore.logout()
        router.replace('/login')
      })
      .catch(() => {})
    return
  }
  if (cmd === 'docs') {
    ElMessage.info('接口文档见项目 docs/02-接口文档.md，统一前缀 /api/v1')
  }
}
</script>

<style scoped>
.layout {
  height: 100%;
}

.aside {
  background: #0f3e37;
  transition: width 0.2s ease;
  overflow: hidden;
}

.brand {
  height: 64px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo {
  font-size: 22px;
}

.brand-text {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.2;
  display: flex;
  flex-direction: column;
  white-space: nowrap;
}

.brand-text small {
  font-size: 11px;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.6);
}

.menu {
  border-right: none;
  background: transparent;
  --el-menu-bg-color: transparent;
  --el-menu-text-color: rgba(255, 255, 255, 0.78);
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.08);
  --el-menu-active-color: #ffffff;
}

.menu :deep(.el-menu-item.is-active) {
  background: var(--hk-primary);
  border-radius: 8px;
  margin: 4px 8px;
}

.menu :deep(.el-menu-item) {
  margin: 4px 8px;
  border-radius: 8px;
  height: 46px;
}

.header {
  height: 64px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--hk-border);
  padding: 0 20px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.collapse-btn {
  font-size: 18px;
  cursor: pointer;
  color: var(--hk-text-sub);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}

.user-name {
  font-size: 14px;
}

.main {
  padding: 20px;
  background: var(--hk-bg);
  overflow-y: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
