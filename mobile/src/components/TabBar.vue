<template>
  <view class="tabbar">
    <view
      v-for="item in items"
      :key="item.key"
      class="tab"
      :class="{ active: current === item.key }"
      @click="go(item)"
    >
      <text class="icon">{{ item.icon }}</text>
      <text class="label">{{ item.label }}</text>
    </view>
  </view>
</template>

<script setup>
const props = defineProps({
  current: { type: String, default: 'index' },
})

const items = [
  { key: 'index', label: '首页', icon: '🏠', url: '/pages/index/index' },
  { key: 'qa', label: '问答', icon: '💬', url: '/pages/qa/index' },
  { key: 'mine', label: '我的', icon: '👤', url: '/pages/mine/index' },
]

function go(item) {
  if (item.key === props.current) return
  uni.reLaunch({ url: item.url })
}
</script>

<style scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 110rpx;
  padding-bottom: env(safe-area-inset-bottom);
  background: #ffffff;
  border-top: 1rpx solid #e3ecea;
  display: flex;
  z-index: 99;
}

.tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2rpx;
}

.icon {
  font-size: 40rpx;
  line-height: 1.1;
  filter: grayscale(1);
  opacity: 0.55;
}

.label {
  font-size: 22rpx;
  color: #9aa8a5;
}

.tab.active .icon {
  filter: none;
  opacity: 1;
}

.tab.active .label {
  color: #16796b;
  font-weight: 600;
}
</style>
