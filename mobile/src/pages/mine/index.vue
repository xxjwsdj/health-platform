<template>
  <view class="hk-page">
    <!-- 个人信息 -->
    <view class="profile-hero">
      <view class="avatar">{{ avatarText }}</view>
      <view class="p-info">
        <text class="p-name">{{ user ? user.nickname : '未登录' }}</text>
        <text class="p-role">{{ user ? roleText : '登录后可收藏文章、提出健康问题' }}</text>
      </view>
    </view>

    <!-- 登录卡片 -->
    <view v-if="!user" class="hk-card login-card">
      <text class="login-title">账号登录</text>
      <input v-model="form.username" class="l-input" placeholder="用户名（演示账号：user）" />
      <input v-model="form.password" class="l-input" password placeholder="密码（演示密码：User@123）" />
      <view class="l-btn" :class="{ disabled: logging }" @click="login">
        {{ logging ? '登录中…' : '登 录' }}
      </view>
      <text class="l-tip">演示账号：user / User@123（管理员请使用 PC 管理端）</text>
    </view>

    <!-- 我的收藏 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">我的收藏</text>
        <text class="more" @click="loadFavorites">刷新</text>
      </view>

      <template v-if="user">
        <ArticleCard v-for="a in favorites" :key="a.id" :article="a" @click="goArticle" />
        <view v-if="!favorites.length" class="hk-empty">还没有收藏，去首页看看吧</view>
      </template>
      <view v-else class="hk-empty">登录后展示收藏内容</view>
    </view>

    <!-- 合规与声明 -->
    <view class="hk-card compliance">
      <text class="c-title">合规与免责声明</text>
      <text class="c-line">• 本平台内容仅为健康知识科普，不能替代医生诊断与治疗，如有不适请及时就医。</text>
      <text class="c-line">• 全部配图由 AIGC 生成并显示「AI 生成」标识；AI 语音播报由浏览器实时合成，无第三方音频素材。</text>
      <text class="c-line">• 仅采集账号与昵称，不收集身份证、病历号等敏感健康个人信息；手机号对外脱敏展示。</text>
      <text class="c-line">• 接口已启用参数化查询、字段脱敏、JWT 鉴权与访问限流；明细见项目 docs/ 目录。</text>
    </view>

    <view v-if="user" class="logout" @click="logout">退出登录</view>

    <TabBar current="mine" />
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import ArticleCard from '../../components/ArticleCard.vue'
import TabBar from '../../components/TabBar.vue'
import { authApi, favoriteApi } from '../../api'
import { TOKEN_KEY, USER_KEY } from '../../api/request'

const user = ref(null)
const favorites = ref([])
const logging = ref(false)
const form = ref({ username: 'user', password: 'User@123' })

const avatarText = computed(() => (user.value ? (user.value.nickname || 'U').slice(0, 1) : '👤'))
const roleText = computed(() => {
  const map = { admin: '系统管理员', editor: '科普编辑', user: '普通用户' }
  return map[user.value?.role] || '普通用户'
})

function readUser() {
  try {
    user.value = JSON.parse(uni.getStorageSync(USER_KEY) || 'null')
  } catch (e) {
    user.value = null
  }
}

async function login() {
  if (!form.value.username || !form.value.password) {
    uni.showToast({ title: '请输入用户名和密码', icon: 'none' })
    return
  }
  logging.value = true
  try {
    const { data } = await authApi.login({
      username: form.value.username.trim(),
      password: form.value.password,
    })
    uni.setStorageSync(TOKEN_KEY, data.token)
    uni.setStorageSync(USER_KEY, JSON.stringify(data.user))
    user.value = data.user
    uni.showToast({ title: `欢迎，${data.user.nickname}`, icon: 'none' })
    loadFavorites()
  } catch (e) { /* toast 已提示 */ } finally {
    logging.value = false
  }
}

async function loadFavorites() {
  if (!uni.getStorageSync(TOKEN_KEY)) {
    favorites.value = []
    return
  }
  try {
    const { data } = await favoriteApi.list({ page: 1, pageSize: 20 })
    favorites.value = data
  } catch (e) { /* 忽略 */ }
}

function logout() {
  uni.showModal({
    title: '提示',
    content: '确定退出登录吗？',
    success: (r) => {
      if (!r.confirm) return
      uni.removeStorageSync(TOKEN_KEY)
      uni.removeStorageSync(USER_KEY)
      user.value = null
      favorites.value = []
      uni.showToast({ title: '已退出', icon: 'none' })
    },
  })
}

function goArticle(id) {
  uni.navigateTo({ url: `/pages/article/detail?id=${id}` })
}

onShow(() => {
  readUser()
  loadFavorites()
})
</script>

<style scoped>
.profile-hero {
  margin: 24rpx;
  padding: 34rpx 30rpx;
  border-radius: 28rpx;
  background: linear-gradient(140deg, #16796b 0%, #1f9b86 60%, #2f8fd8 130%);
  color: #fff;
  display: flex;
  align-items: center;
  gap: 22rpx;
}

.avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 44rpx;
  font-weight: 700;
}

.p-info {
  flex: 1;
}

.p-name {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
}

.p-role {
  display: block;
  font-size: 23rpx;
  color: rgba(255, 255, 255, 0.82);
  margin-top: 6rpx;
}

.login-card {
  margin: 0 24rpx 8rpx;
  padding: 30rpx;
}

.login-title {
  display: block;
  font-size: 29rpx;
  font-weight: 600;
  margin-bottom: 20rpx;
}

.l-input {
  height: 88rpx;
  background: #f5f8f7;
  border-radius: 14rpx;
  padding: 0 22rpx;
  font-size: 27rpx;
  margin-bottom: 18rpx;
}

.l-btn {
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  background: #16796b;
  color: #fff;
  border-radius: 999rpx;
  font-size: 29rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
}

.l-btn.disabled {
  opacity: 0.6;
}

.l-tip {
  display: block;
  margin-top: 16rpx;
  font-size: 21rpx;
  color: #9aa8a5;
  text-align: center;
}

.section {
  margin-top: 30rpx;
  padding: 0 24rpx;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 700;
}

.more {
  font-size: 23rpx;
  color: #6b7c79;
}

.compliance {
  margin: 24rpx;
  padding: 26rpx;
}

.c-title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  margin-bottom: 14rpx;
}

.c-line {
  display: block;
  font-size: 23rpx;
  color: #6b7c79;
  line-height: 1.9;
  margin-bottom: 8rpx;
}

.logout {
  margin: 10rpx 24rpx 30rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  background: #fff;
  border: 1rpx solid #f0d6d5;
  color: #d9534f;
  border-radius: 999rpx;
  font-size: 27rpx;
}
</style>
