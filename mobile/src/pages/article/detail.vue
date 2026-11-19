<template>
  <view class="hk-page">
    <view v-if="loading" class="hk-empty">加载中…</view>

    <template v-else-if="article">
      <!-- 封面（AIGC 素材 + 可见标识） -->
      <view class="cover-wrap">
        <image v-if="article.cover" class="cover" :src="assetUrl(article.cover)" mode="aspectFill" />
        <text v-if="article.isAiCover" class="hk-ai-badge">AI 生成 · 仅作示意</text>
      </view>

      <view class="content-card hk-card">
        <text class="title">{{ article.title }}</text>

        <view class="meta">
          <text class="hk-tag">{{ article.categoryName }}</text>
          <text>{{ formatDate(article.publishedAt) }}</text>
          <text>👁 {{ article.viewCount }}</text>
          <text>⭐ {{ article.favoriteCount }}</text>
        </view>

        <text class="summary">{{ article.summary }}</text>

        <!-- AI 配音控制条：Web Speech API 实时合成，无需音频素材 -->
        <view class="tts-bar">
          <view class="tts-head">
            <text class="tts-title">🔊 AI 语音播报</text>
            <text class="tts-label">合成语音 · 仅供科普学习</text>
          </view>
          <view class="tts-ctrl">
            <view class="tts-btn primary" @click="speak">
              {{ speaking ? (paused ? '继续朗读' : '重新朗读') : '开始朗读' }}
            </view>
            <view class="tts-btn" @click="pauseOrResume">{{ paused ? '继续' : '暂停' }}</view>
            <view class="tts-btn" @click="stop">停止</view>
            <view class="tts-btn" @click="changeRate">语速 {{ rate.toFixed(2) }}x</view>
          </view>
          <text class="tts-hint">逐字朗读标题、摘要与正文；切换页面会自动停止。</text>
        </view>

        <!-- 正文（Markdown 结构化渲染） -->
        <view class="content">
          <block v-for="(b, i) in blocks" :key="i">
            <view v-if="b.type === 'h2'" class="b-h2">{{ b.text }}</view>
            <view v-else-if="b.type === 'h1'" class="b-h1">{{ b.text }}</view>
            <view v-else-if="b.type === 'quote'" class="b-quote">{{ b.text }}</view>
            <view v-else-if="b.type === 'li'" class="b-li">
              <text class="dot">•</text><text class="li-text">{{ b.text }}</text>
            </view>
            <view v-else-if="b.type === 'p'" class="b-p">{{ b.text }}</view>
            <view v-else class="b-gap" />
          </block>
        </view>

        <view v-if="article.source" class="source">参考来源：{{ article.source }}</view>

        <view class="hk-disclaimer">{{ article.disclaimer }}</view>

        <view class="ai-note">
          <text class="hk-tag">AIGC 声明</text>
          <text class="ai-text">{{ article.aiDisclaimer || '本文配图由 AI 生成，仅作科普示意' }}</text>
        </view>
      </view>

      <!-- 底部操作条 -->
      <view class="actionbar">
        <view class="act" @click="goBack">
          <text class="act-icon">←</text><text>返回</text>
        </view>
        <view class="act" :class="{ active: favorited }" @click="toggleFavorite">
          <text class="act-icon">{{ favorited ? '★' : '☆' }}</text>
          <text>{{ favorited ? '已收藏' : '收藏' }}</text>
        </view>
        <view class="act" @click="shareTip">
          <text class="act-icon">↗</text><text>分享</text>
        </view>
      </view>
    </template>

    <view v-else class="hk-empty">文章不存在或已下线</view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { articleApi, favoriteApi } from '../../api'
import { TOKEN_KEY } from '../../api/request'
import { assetUrl, formatDate, contentBlocks, stripMarkdown } from '../../utils/format'

const article = ref(null)
const loading = ref(true)
const favorited = ref(false)
const speaking = ref(false)
const paused = ref(false)
const rate = ref(0.95)
const rates = [0.8, 0.95, 1.1, 1.25]

let currentId = null
let synth = null

const blocks = computed(() => contentBlocks(article.value?.content || ''))

onLoad(async (options = {}) => {
  currentId = options.id
  await loadDetail()
})

onUnload(() => {
  stop()
})

async function loadDetail() {
  loading.value = true
  try {
    const { data } = await articleApi.detail(currentId)
    article.value = data
    uni.setNavigationBarTitle({ title: data.categoryName || '文章详情' })
    await checkFavorite()
  } catch (e) {
    /* toast 已提示 */
  } finally {
    loading.value = false
  }
}

async function checkFavorite() {
  if (!uni.getStorageSync(TOKEN_KEY)) return
  try {
    const { data } = await favoriteApi.list({ pageSize: 50 })
    favorited.value = data.some((a) => String(a.id) === String(currentId))
  } catch (e) { /* 忽略 */ }
}

async function toggleFavorite() {
  if (!uni.getStorageSync(TOKEN_KEY)) {
    uni.showModal({
      title: '需要登录',
      content: '收藏功能需要登录，是否前往「我的」页面登录？',
      success: (r) => { if (r.confirm) uni.reLaunch({ url: '/pages/mine/index' }) },
    })
    return
  }
  try {
    if (favorited.value) {
      await favoriteApi.remove(currentId)
      favorited.value = false
      uni.showToast({ title: '已取消收藏', icon: 'none' })
    } else {
      await favoriteApi.add(Number(currentId))
      favorited.value = true
      uni.showToast({ title: '收藏成功', icon: 'none' })
    }
  } catch (e) { /* toast 已提示 */ }
}

function goBack() {
  uni.navigateBack()
}

function shareTip() {
  uni.showToast({ title: '长按标题可复制分享；本演示未接入第三方分享 SDK', icon: 'none' })
}

/* ---------------- AI 配音 ---------------- */
function ensureTts() {
  // #ifdef H5
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    synth = window.speechSynthesis
    return true
  }
  // #endif
  return false
}

function speak() {
  if (!ensureTts()) {
    uni.showToast({ title: '语音播报请在 H5 端体验', icon: 'none' })
    return
  }
  // #ifdef H5
  if (synth.paused) {
    synth.resume()
    speaking.value = true
    paused.value = false
    return
  }
  synth.cancel()
  const text = [
    article.value.title,
    article.value.summary,
    stripMarkdown(article.value.content),
  ].join('。')
  const utter = new SpeechSynthesisUtterance(text)
  utter.lang = 'zh-CN'
  utter.rate = rate.value
  utter.pitch = 1
  utter.onend = () => { speaking.value = false; paused.value = false }
  utter.onerror = () => { speaking.value = false; paused.value = false }
  synth.speak(utter)
  speaking.value = true
  paused.value = false
  // #endif
}

function pauseOrResume() {
  if (!synth) {
    uni.showToast({ title: '请先开始朗读', icon: 'none' })
    return
  }
  // #ifdef H5
  if (synth.speaking && !synth.paused) {
    synth.pause()
    paused.value = true
  } else if (synth.paused) {
    synth.resume()
    paused.value = false
  } else {
    uni.showToast({ title: '请先开始朗读', icon: 'none' })
  }
  // #endif
}

function stop() {
  // #ifdef H5
  if (synth) synth.cancel()
  // #endif
  speaking.value = false
  paused.value = false
}

function changeRate() {
  const idx = rates.indexOf(rate.value)
  rate.value = rates[(idx + 1) % rates.length]
  uni.showToast({ title: `语速 ${rate.value.toFixed(2)}x，重新开始朗读生效`, icon: 'none' })
}
</script>

<style scoped>
.cover-wrap {
  position: relative;
  width: 100%;
  height: 340rpx;
  background: #e6f4f1;
}

.cover {
  width: 100%;
  height: 340rpx;
}

.content-card {
  margin: -24rpx 24rpx 0;
  padding: 30rpx 28rpx;
  position: relative;
  border-radius: 28rpx;
}

.title {
  display: block;
  font-size: 38rpx;
  font-weight: 700;
  line-height: 1.45;
}

.meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14rpx;
  margin: 18rpx 0 20rpx;
  font-size: 22rpx;
  color: #9aa8a5;
}

.summary {
  display: block;
  background: #e6f4f1;
  color: #1f6a5f;
  padding: 20rpx 22rpx;
  border-radius: 14rpx;
  font-size: 26rpx;
  line-height: 1.8;
}

.tts-bar {
  margin: 26rpx 0;
  padding: 22rpx;
  border-radius: 18rpx;
  background: linear-gradient(135deg, #f0f8f6, #eaf3fb);
  border: 1rpx solid #d8ebe7;
}

.tts-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.tts-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #16796b;
}

.tts-label {
  font-size: 20rpx;
  color: #6b7c79;
  background: #fff;
  padding: 4rpx 12rpx;
  border-radius: 999rpx;
}

.tts-ctrl {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.tts-btn {
  padding: 12rpx 20rpx;
  background: #fff;
  border-radius: 999rpx;
  font-size: 23rpx;
  color: #4a5c59;
  border: 1rpx solid #d8ebe7;
}

.tts-btn.primary {
  background: #16796b;
  color: #fff;
  border-color: #16796b;
  font-weight: 600;
}

.tts-hint {
  display: block;
  margin-top: 14rpx;
  font-size: 20rpx;
  color: #9aa8a5;
}

.content {
  margin-top: 20rpx;
}

.b-h1 {
  font-size: 34rpx;
  font-weight: 700;
  margin: 22rpx 0 12rpx;
}

.b-h2 {
  font-size: 30rpx;
  font-weight: 700;
  color: #16796b;
  margin: 28rpx 0 14rpx;
  padding-left: 16rpx;
  border-left: 6rpx solid #16796b;
}

.b-p {
  font-size: 28rpx;
  line-height: 1.9;
  color: #2d3f3c;
  margin: 8rpx 0;
}

.b-li {
  display: flex;
  gap: 10rpx;
  font-size: 27rpx;
  line-height: 1.85;
  color: #2d3f3c;
  margin: 6rpx 0;
}

.dot {
  color: #16796b;
}

.li-text {
  flex: 1;
}

.b-quote {
  font-size: 25rpx;
  color: #8a6d3b;
  background: #fdf6e7;
  padding: 16rpx 20rpx;
  border-radius: 10rpx;
  line-height: 1.8;
  margin: 14rpx 0;
}

.b-gap {
  height: 14rpx;
}

.source {
  margin-top: 26rpx;
  font-size: 22rpx;
  color: #9aa8a5;
  line-height: 1.7;
}

.ai-note {
  margin-top: 20rpx;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
}

.ai-text {
  font-size: 22rpx;
  color: #6b7c79;
}

.actionbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 110rpx;
  padding-bottom: env(safe-area-inset-bottom);
  background: #fff;
  border-top: 1rpx solid #e3ecea;
  display: flex;
  z-index: 98;
}

.act {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2rpx;
  font-size: 22rpx;
  color: #6b7c79;
}

.act-icon {
  font-size: 34rpx;
  line-height: 1.1;
}

.act.active {
  color: #e8833a;
  font-weight: 600;
}
</style>
