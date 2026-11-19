import { createRouter, createWebHistory } from 'vue-router'
import AdminLayout from '@/layout/AdminLayout.vue'
import { TOKEN_KEY, USER_KEY } from '@/api/request'

export const menuRoutes = [
  {
    path: 'dashboard',
    name: 'dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: { title: '数据看板', icon: 'DataBoard' },
  },
  {
    path: 'articles',
    name: 'articles',
    component: () => import('@/views/ArticleListView.vue'),
    meta: { title: '文章管理', icon: 'Document' },
  },
  {
    path: 'categories',
    name: 'categories',
    component: () => import('@/views/CategoryView.vue'),
    meta: { title: '分类管理', icon: 'Collection' },
  },
  {
    path: 'questions',
    name: 'questions',
    component: () => import('@/views/QuestionView.vue'),
    meta: { title: '问答审核', icon: 'ChatDotRound' },
  },
  {
    path: 'assets',
    name: 'assets',
    component: () => import('@/views/AssetView.vue'),
    meta: { title: '素材库', icon: 'Picture' },
  },
  {
    path: 'users',
    name: 'users',
    component: () => import('@/views/UserView.vue'),
    meta: { title: '用户管理', icon: 'User', roles: ['admin'] },
  },
  {
    path: 'compliance',
    name: 'compliance',
    component: () => import('@/views/ComplianceView.vue'),
    meta: { title: '合规说明', icon: 'Stamp' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true, title: '登录' },
    },
    {
      path: '/',
      component: AdminLayout,
      redirect: '/dashboard',
      children: menuRoutes,
    },
    { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
  ],
})

router.beforeEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · 康知 HealthKnow` : '康知 HealthKnow'

  const token = localStorage.getItem(TOKEN_KEY)
  if (!to.meta.public && !token) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'login' && token) return { name: 'dashboard' }

  // 路由级角色校验（防止手动输入 URL 越权进入页面）
  if (to.meta.roles) {
    let user = null
    try { user = JSON.parse(localStorage.getItem(USER_KEY) || 'null') } catch (e) { user = null }
    if (!user || !to.meta.roles.includes(user.role)) return { name: 'dashboard' }
  }
  return true
})

export default router
