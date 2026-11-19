<template>
  <view class="hk-page">
    <!-- 搜索条 -->
    <view class="searchbar">
      <view class="input-wrap">
        <text class="s-icon">🔍</text>
        <input
          v-model="keyword"
          class="input"
          :focus="autoFocus"
          placeholder="搜索标题、摘要或标签"
          confirm-type="search"
          @confirm="reload"
        />
        <text v-if="keyword" class="clear" @click="clearKeyword">✕</text>
      </view>
      <text class="search-btn" @click="reload">搜索</text>
    </view>

    <view class="bar">
      <text class="cur">{{ title }}</text>
      <view class="sorts">
        <text :class="{ on: sort === 'latest' }" @click="changeSort('latest')">最新</text>
        <text :class="{ on: sort === 'hottest' }" @click="changeSort('hottest')">最热</text>
      </view>
    </view>

    <view class="list">
      <ArticleCard v-for="a in articles" :key="a.id" :article="a" @click="goArticle" />

      <view v-if="loading" class="loading">加载中…</view>
      <view v-else-if="!articles.length" class="hk-empty">
        没有找到相关文章{{ keyword ? '「' + keyword + '」' : '' }}
      </view>
      <view v-else-if="noMore" class="loading">— 已经到底啦 —</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onReachBottom } from '@dcloudio/uni-app'
import ArticleCard from '../../components/ArticleCard.vue'
import { articleApi } from '../../api'

const keyword = ref('')
const title = ref('全部科普')
const sort = ref('latest')
const articles = ref([])
const page = ref(1)
const pageSize = 10
const total = ref(0)
const loading = ref(false)
const noMore = ref(false)
const autoFocus = ref(false)
const categoryId = ref('')

onLoad((options = {}) => {
  if (options.categoryId) categoryId.value = options.categoryId
  if (options.name) title.value = decodeURIComponent(options.name)
  if (options.keyword) keyword.value = decodeURIComponent(options.keyword)
  if (options.focus === '1') {
    autoFocus.value = true
    title.value = '搜索科普'
  }
  fetchList(true)
})

async function fetchList(reset = false) {
  if (loading.value) return
  if (reset) {
    page.value = 1
    noMore.value = false
    articles.value = []
  }
  loading.value = true
  try {
    const params = { page: page.value, pageSize, sort: sort.value }
    if (categoryId.value) params.categoryId = categoryId.value
    if (keyword.value.trim()) params.keyword = keyword.value.trim()

    const { data, meta } = await articleApi.list(params)
    articles.value = reset ? data : articles.value.concat(data)
    total.value = meta?.total ?? articles.value.length
    noMore.value = articles.value.length >= total.value
    if (!noMore.value) page.value += 1
  } catch (e) {
    /* toast 已提示 */
  } finally {
    loading.value = false
  }
}

function reload() {
  fetchList(true)
}

function clearKeyword() {
  keyword.value = ''
  fetchList(true)
}

function changeSort(s) {
  if (sort.value === s) return
  sort.value = s
  fetchList(true)
}

function goArticle(id) {
  uni.navigateTo({ url: `/pages/article/detail?id=${id}` })
}

onReachBottom(() => {
  if (!noMore.value && !loading.value) fetchList(false)
})
</script>

<style scoped>
.searchbar {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  background: #fff;
  gap: 16rpx;
}

.input-wrap {
  flex: 1;
  height: 72rpx;
  background: #f2f7f6;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  padding: 0 22rpx;
}

.s-icon {
  font-size: 26rpx;
  margin-right: 10rpx;
}

.input {
  flex: 1;
  font-size: 26rpx;
}

.clear {
  font-size: 24rpx;
  color: #9aa8a5;
  padding: 0 6rpx;
}

.search-btn {
  font-size: 27rpx;
  color: #16796b;
  font-weight: 600;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 30rpx 6rpx;
}

.cur {
  font-size: 30rpx;
  font-weight: 700;
}

.sorts {
  display: flex;
  gap: 8rpx;
  background: #eef4f3;
  border-radius: 999rpx;
  padding: 4rpx;
}

.sorts text {
  font-size: 23rpx;
  color: #6b7c79;
  padding: 6rpx 20rpx;
  border-radius: 999rpx;
}

.sorts text.on {
  background: #fff;
  color: #16796b;
  font-weight: 600;
}

.list {
  padding: 20rpx 30rpx 40rpx;
}

.loading {
  text-align: center;
  font-size: 24rpx;
  color: #9aa8a5;
  padding: 30rpx 0;
}
</style>
