<template>
  <view class="hk-page">
    <!-- 品牌头部 -->
    <view class="hero">
      <view class="hero-top">
        <view>
          <text class="hello">你好，健康学习者 👋</text>
          <text class="brand">康知 HealthKnow</text>
        </view>
        <text class="logo">🩺</text>
      </view>

      <view class="search" @click="goSearch">
        <text class="search-icon">🔍</text>
        <text class="search-ph">搜索科普文章，如「高血压」「失眠」</text>
      </view>
    </view>

    <!-- 首页横幅（AIGC 素材） -->
    <view class="banner" @click="goArticle(1)">
      <image class="banner-img" :src="assetUrl('/assets/images/banner-home.webp')" mode="aspectFill" />
      <view class="banner-mask">
        <text class="banner-title">把健康知识，讲给每一个家庭</text>
        <text class="banner-sub">6 大主题 · 已收录 {{ total }} 篇科普</text>
      </view>
      <text class="hk-ai-badge">AI 生成 · 仅作示意</text>
    </view>

    <!-- 分类 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">科普分类</text>
        <text class="more" @click="goCategories">全部 ›</text>
      </view>
      <scroll-view class="cats" scroll-x :show-scrollbar="false">
        <view v-for="c in categories" :key="c.id" class="cat-item" @click="goCategory(c)">
          <text class="cat-icon">{{ c.icon }}</text>
          <text class="cat-name">{{ c.name }}</text>
          <text class="cat-count">{{ c.articleCount }} 篇</text>
        </view>
      </scroll-view>
    </view>

    <!-- 推荐列表 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">为你推荐</text>
        <view class="switch">
          <text :class="{ on: sort === 'latest' }" @click="changeSort('latest')">最新</text>
          <text :class="{ on: sort === 'hottest' }" @click="changeSort('hottest')">最热</text>
        </view>
      </view>

      <template v-if="loading">
        <view class="skeleton" v-for="i in 3" :key="i" />
      </template>
      <template v-else>
        <ArticleCard
          v-for="a in articles"
          :key="a.id"
          :article="a"
          @click="goArticle"
        />
        <view v-if="!articles.length" class="hk-empty">暂无文章，请稍后再来</view>
      </template>
    </view>

    <view class="foot-tip">内容仅供健康科普，不能替代医生诊断与治疗</view>

    <TabBar current="index" />
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import ArticleCard from '../../components/ArticleCard.vue'
import TabBar from '../../components/TabBar.vue'
import { articleApi, categoryApi } from '../../api'
import { assetUrl } from '../../utils/format'

const categories = ref([])
const articles = ref([])
const total = ref(0)
const sort = ref('latest')
const loading = ref(true)

async function loadHome() {
  loading.value = true
  try {
    const [cats, arts] = await Promise.all([
      categoryApi.list(),
      articleApi.list({ page: 1, pageSize: 10, sort: sort.value }),
    ])
    categories.value = cats.data
    articles.value = arts.data
    total.value = arts.meta?.total ?? arts.data.length
  } catch (e) {
    /* 统一 toast 已提示 */
  } finally {
    loading.value = false
  }
}

function changeSort(s) {
  if (sort.value === s) return
  sort.value = s
  loadHome()
}

function goArticle(id) {
  uni.navigateTo({ url: `/pages/article/detail?id=${id}` })
}

function goCategory(c) {
  uni.navigateTo({ url: `/pages/category/index?categoryId=${c.id}&name=${encodeURIComponent(c.name)}` })
}

function goCategories() {
  uni.navigateTo({ url: '/pages/category/index?name=全部科普' })
}

function goSearch() {
  uni.navigateTo({ url: '/pages/category/index?name=搜索&focus=1' })
}

onShow(loadHome)
</script>

<style scoped>
.hero {
  padding: 30rpx 30rpx 34rpx;
  background: linear-gradient(160deg, #16796b 0%, #1f9b86 100%);
  border-radius: 0 0 36rpx 36rpx;
}

.hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.hello {
  display: block;
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.75);
}

.brand {
  display: block;
  font-size: 38rpx;
  font-weight: 700;
  color: #fff;
  margin-top: 6rpx;
  letter-spacing: 1rpx;
}

.logo {
  font-size: 52rpx;
}

.search {
  margin-top: 26rpx;
  height: 76rpx;
  background: rgba(255, 255, 255, 0.94);
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  padding: 0 26rpx;
}

.search-icon {
  font-size: 28rpx;
  margin-right: 12rpx;
}

.search-ph {
  font-size: 25rpx;
  color: #9aa8a5;
}

.banner {
  position: relative;
  margin: -20rpx 30rpx 0;
  height: 260rpx;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 12rpx 32rpx rgba(22, 121, 107, 0.18);
}

.banner-img {
  width: 100%;
  height: 260rpx;
}

.banner-mask {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 40rpx 26rpx 22rpx;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.55) 100%);
}

.banner-title {
  display: block;
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}

.banner-sub {
  display: block;
  color: rgba(255, 255, 255, 0.85);
  font-size: 22rpx;
  margin-top: 4rpx;
}

.section {
  margin-top: 34rpx;
  padding: 0 30rpx;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 31rpx;
  font-weight: 700;
  color: #1f2d2b;
}

.more {
  font-size: 24rpx;
  color: #6b7c79;
}

.switch {
  display: flex;
  gap: 8rpx;
  background: #eef4f3;
  border-radius: 999rpx;
  padding: 4rpx;
}

.switch text {
  font-size: 23rpx;
  color: #6b7c79;
  padding: 6rpx 20rpx;
  border-radius: 999rpx;
}

.switch text.on {
  background: #fff;
  color: #16796b;
  font-weight: 600;
  box-shadow: 0 2rpx 8rpx rgba(22, 121, 107, 0.12);
}

.cats {
  white-space: nowrap;
}

.cat-item {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 150rpx;
  height: 150rpx;
  margin-right: 18rpx;
  background: #fff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(22, 121, 107, 0.06);
}

.cat-icon {
  font-size: 44rpx;
}

.cat-name {
  font-size: 24rpx;
  color: #1f2d2b;
  margin-top: 8rpx;
}

.cat-count {
  font-size: 20rpx;
  color: #9aa8a5;
}

.skeleton {
  height: 220rpx;
  border-radius: 24rpx;
  margin-bottom: 20rpx;
  background: linear-gradient(90deg, #eef4f3 25%, #f7fbfa 37%, #eef4f3 63%);
  background-size: 400% 100%;
  animation: shine 1.3s ease infinite;
}

@keyframes shine {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}

.foot-tip {
  text-align: center;
  font-size: 22rpx;
  color: #b3c0bd;
  padding: 20rpx 0 10rpx;
}
</style>
