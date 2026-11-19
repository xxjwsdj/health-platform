<template>
  <view class="hk-page">
    <view class="qa-hero">
      <text class="qa-title">健康问答</text>
      <text class="qa-sub">以下问答均经内容管理员审核答复，仅供健康科普参考</text>
      <view class="ask-btn" @click="openAsk">＋ 我要提问</view>
    </view>

    <view class="list">
      <view
        v-for="q in list"
        :key="q.id"
        class="qa-card hk-card"
        @click="toggle(q.id)"
      >
        <view class="q-head">
          <text class="q-title">{{ q.title }}</text>
          <text class="arrow">{{ expanded === q.id ? '−' : '+' }}</text>
        </view>

        <view class="q-meta">
          <text class="hk-tag">{{ q.categoryName }}</text>
          <text class="time">{{ formatDate(q.createdAt) }}</text>
        </view>

        <text class="q-content" :class="{ 'ellipsis-2': expanded !== q.id }">{{ q.content }}</text>

        <view v-if="expanded === q.id" class="q-answer">
          <view class="answer-label">🩺 管理员答复</view>
          <text class="answer-text">{{ q.answer }}</text>
        </view>
      </view>

      <view v-if="loading" class="loading">加载中…</view>
      <view v-else-if="!list.length" class="hk-empty">暂无问答</view>
    </view>

    <view class="foot-tip">答复内容不能替代医生面诊，如有不适请及时就医</view>

    <!-- 提问弹窗 -->
    <view v-if="askVisible" class="mask" @click="askVisible = false">
      <view class="modal" @click.stop>
        <text class="modal-title">提出健康问题</text>
        <text class="modal-tip">
          请勿填写身份证、病历号等敏感信息；问题经管理员审核后答复，答复将附带免责声明。
        </text>

        <input v-model="ask.title" class="m-input" placeholder="问题标题（如：早上血压偏高怎么办）" maxlength="200" />
        <textarea
          v-model="ask.content"
          class="m-textarea"
          placeholder="请描述具体情况（不超过 2000 字）"
          maxlength="2000"
        />

        <picker :range="catNames" @change="onCatChange">
          <view class="m-picker">所属分类：{{ catNames[catIndex] || '请选择' }} ›</view>
        </picker>

        <view class="modal-actions">
          <view class="m-btn" @click="askVisible = false">取消</view>
          <view class="m-btn primary" @click="submitAsk">提交问题</view>
        </view>
      </view>
    </view>

    <TabBar current="qa" />
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import TabBar from '../../components/TabBar.vue'
import { questionApi, categoryApi } from '../../api'
import { TOKEN_KEY } from '../../api/request'
import { formatDate } from '../../utils/format'

const list = ref([])
const loading = ref(true)
const expanded = ref(null)

const askVisible = ref(false)
const ask = ref({ title: '', content: '' })
const categories = ref([])
const catIndex = ref(-1)

const catNames = ref([])

async function loadQuestions() {
  loading.value = true
  try {
    const { data } = await questionApi.list({ page: 1, pageSize: 20 })
    list.value = data
  } catch (e) { /* toast 已提示 */ } finally {
    loading.value = false
  }
}

async function loadCategories() {
  try {
    const { data } = await categoryApi.list()
    categories.value = data
    catNames.value = data.map((c) => c.name)
  } catch (e) { /* 忽略 */ }
}

function toggle(id) {
  expanded.value = expanded.value === id ? null : id
}

function onCatChange(e) {
  catIndex.value = Number(e.detail.value)
}

async function openAsk() {
  if (!uni.getStorageSync(TOKEN_KEY)) {
    uni.showModal({
      title: '需要登录',
      content: '提问需要登录，是否前往「我的」页面登录？',
      success: (r) => { if (r.confirm) uni.reLaunch({ url: '/pages/mine/index' }) },
    })
    return
  }
  ask.value = { title: '', content: '' }
  catIndex.value = -1
  if (!catNames.value.length) await loadCategories()
  askVisible.value = true
}

async function submitAsk() {
  if (!ask.value.title.trim()) {
    uni.showToast({ title: '请填写问题标题', icon: 'none' })
    return
  }
  if (!ask.value.content.trim()) {
    uni.showToast({ title: '请填写问题描述', icon: 'none' })
    return
  }
  try {
    const payload = { title: ask.value.title.trim(), content: ask.value.content.trim() }
    if (catIndex.value >= 0) payload.categoryId = categories.value[catIndex.value].id
    await questionApi.create(payload)
    askVisible.value = false
    uni.showToast({ title: '已提交，等待审核答复', icon: 'none' })
    loadQuestions()
  } catch (e) { /* toast 已提示 */ }
}

onShow(() => {
  loadQuestions()
  if (!catNames.value.length) loadCategories()
})
</script>

<style scoped>
.qa-hero {
  margin: 24rpx;
  padding: 32rpx 30rpx;
  border-radius: 28rpx;
  background: linear-gradient(140deg, #16796b 0%, #2f8fd8 120%);
  color: #fff;
}

.qa-title {
  display: block;
  font-size: 38rpx;
  font-weight: 700;
}

.qa-sub {
  display: block;
  font-size: 23rpx;
  color: rgba(255, 255, 255, 0.82);
  margin-top: 10rpx;
  line-height: 1.6;
}

.ask-btn {
  margin-top: 24rpx;
  display: inline-block;
  background: rgba(255, 255, 255, 0.95);
  color: #16796b;
  font-size: 26rpx;
  font-weight: 600;
  padding: 14rpx 32rpx;
  border-radius: 999rpx;
}

.list {
  padding: 0 24rpx;
}

.qa-card {
  padding: 26rpx 26rpx 22rpx;
  margin-bottom: 20rpx;
}

.q-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16rpx;
}

.q-title {
  flex: 1;
  font-size: 29rpx;
  font-weight: 600;
  line-height: 1.5;
}

.arrow {
  font-size: 34rpx;
  color: #16796b;
  line-height: 1;
}

.q-meta {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin: 12rpx 0;
}

.time {
  font-size: 21rpx;
  color: #9aa8a5;
}

.q-content {
  font-size: 25rpx;
  color: #6b7c79;
  line-height: 1.7;
}

.q-answer {
  margin-top: 20rpx;
  padding: 20rpx;
  background: #f2f8f6;
  border-radius: 14rpx;
  border-left: 6rpx solid #16796b;
}

.answer-label {
  font-size: 23rpx;
  color: #16796b;
  font-weight: 600;
  margin-bottom: 8rpx;
}

.answer-text {
  font-size: 25rpx;
  line-height: 1.85;
  color: #2d3f3c;
  white-space: pre-wrap;
}

.loading {
  text-align: center;
  font-size: 24rpx;
  color: #9aa8a5;
  padding: 30rpx 0;
}

.foot-tip {
  text-align: center;
  font-size: 21rpx;
  color: #b3c0bd;
  padding: 6rpx 0 20rpx;
}

/* 弹窗 */
.mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
  padding: 40rpx;
}

.modal {
  width: 100%;
  background: #fff;
  border-radius: 28rpx;
  padding: 34rpx 30rpx;
}

.modal-title {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
}

.modal-tip {
  display: block;
  font-size: 21rpx;
  color: #9a8b6a;
  background: #fdf6e7;
  padding: 14rpx 16rpx;
  border-radius: 10rpx;
  margin: 14rpx 0 20rpx;
  line-height: 1.6;
}

.m-input {
  height: 84rpx;
  background: #f5f8f7;
  border-radius: 12rpx;
  padding: 0 20rpx;
  font-size: 27rpx;
  margin-bottom: 16rpx;
}

.m-textarea {
  width: 100%;
  height: 200rpx;
  background: #f5f8f7;
  border-radius: 12rpx;
  padding: 18rpx 20rpx;
  font-size: 26rpx;
  box-sizing: border-box;
  margin-bottom: 16rpx;
}

.m-picker {
  height: 84rpx;
  line-height: 84rpx;
  background: #f5f8f7;
  border-radius: 12rpx;
  padding: 0 20rpx;
  font-size: 26rpx;
  color: #4a5c59;
}

.modal-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 26rpx;
}

.m-btn {
  flex: 1;
  height: 84rpx;
  line-height: 84rpx;
  text-align: center;
  border-radius: 999rpx;
  font-size: 28rpx;
  background: #f0f4f3;
  color: #4a5c59;
}

.m-btn.primary {
  background: #16796b;
  color: #fff;
  font-weight: 600;
}
</style>
