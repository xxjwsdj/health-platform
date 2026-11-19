<template>
  <view class="card" @click="emit('click', article.id)">
    <view class="cover-wrap">
      <image v-if="article.cover" class="cover" :src="assetUrl(article.cover)" mode="aspectFill" />
      <view v-else class="cover-placeholder">📄</view>
      <text v-if="article.isAiCover" class="hk-ai-badge">AI 生成</text>
    </view>

    <view class="body">
      <text class="title ellipsis-2">{{ article.title }}</text>
      <text class="summary ellipsis-2">{{ article.summary }}</text>
      <view class="meta">
        <text class="cat">{{ article.categoryIcon || '📚' }} {{ article.categoryName }}</text>
        <text class="views">👁 {{ article.viewCount }}</text>
      </view>
      <view class="tags">
        <text v-for="t in tags" :key="t" class="hk-tag">{{ t }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { assetUrl, splitTags } from '../utils/format'

const props = defineProps({
  article: { type: Object, required: true },
})
const emit = defineEmits(['click'])

const tags = computed(() => splitTags(props.article.tags))
</script>

<style scoped>
.card {
  display: flex;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 28rpx rgba(22, 121, 107, 0.07);
}

.cover-wrap {
  position: relative;
  width: 180rpx;
  height: 180rpx;
  flex-shrink: 0;
  border-radius: 16rpx;
  overflow: hidden;
  background: #e6f4f1;
}

.cover {
  width: 180rpx;
  height: 180rpx;
}

.cover-placeholder {
  width: 180rpx;
  height: 180rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48rpx;
}

.body {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.title {
  font-size: 29rpx;
  font-weight: 600;
  line-height: 1.45;
  color: #1f2d2b;
}

.summary {
  font-size: 24rpx;
  color: #6b7c79;
  line-height: 1.5;
  margin-top: 8rpx;
  flex: 1;
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #9aa8a5;
}

.cat {
  color: #16796b;
}

.tags {
  margin-top: 8rpx;
  display: flex;
  flex-wrap: wrap;
}
</style>
