<template>
  <div class="dashboard">
    <h2 class="hk-page-title">数据看板</h2>
    <p class="hk-page-desc">平台运行概览，数据实时来自 <code>/api/v1/stats/overview</code></p>

    <el-row :gutter="16">
      <el-col v-for="card in cards" :key="card.label" :xs="12" :sm="12" :md="6">
        <div class="stat-card">
          <div class="stat-icon" :style="{ background: card.bg, color: card.color }">
            <el-icon><component :is="card.icon" /></el-icon>
          </div>
          <div class="stat-body">
            <p class="stat-label">{{ card.label }}</p>
            <p class="stat-value">{{ card.value }}</p>
            <p class="stat-extra">{{ card.extra }}</p>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mt">
      <el-col :xs="24" :md="16">
        <div class="hk-card">
          <div class="card-head">
            <h3>近 7 日内容与阅读趋势</h3>
            <span class="hint">按文章发布时间聚合，非用户行为埋点</span>
          </div>
          <div ref="trendRef" class="chart" />
        </div>
      </el-col>
      <el-col :xs="24" :md="8">
        <div class="hk-card">
          <div class="card-head">
            <h3>分类内容分布</h3>
          </div>
          <div ref="pieRef" class="chart" />
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mt">
      <el-col :xs="24" :md="14">
        <div class="hk-card">
          <div class="card-head">
            <h3>最近发布</h3>
            <el-button link type="primary" @click="router.push('/articles')">查看全部</el-button>
          </div>
          <el-table :data="latest" size="small" :show-header="true" empty-text="暂无数据">
            <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
            <el-table-column prop="categoryName" label="分类" width="100" />
            <el-table-column prop="viewCount" label="阅读" width="80" align="right" />
            <el-table-column prop="publishedAt" label="发布时间" width="160" />
          </el-table>
        </div>
      </el-col>
      <el-col :xs="24" :md="10">
        <div class="hk-card">
          <div class="card-head">
            <h3>待审核问答</h3>
            <el-tag v-if="stats.pending?.length" type="warning" effect="light" size="small">
              {{ stats.cards.pendingCount }} 条待处理
            </el-tag>
            <el-tag v-else type="success" effect="light" size="small">全部已处理</el-tag>
          </div>

          <div v-if="!stats.pending?.length" class="empty-block">
            <el-icon><CircleCheck /></el-icon>
            <span>暂无待审核问答</span>
          </div>
          <div
            v-for="q in stats.pending"
            :key="q.id"
            class="pending-item"
            @click="router.push('/questions')"
          >
            <div class="pending-title">{{ q.title }}</div>
            <div class="pending-meta">
              <el-tag size="small" type="info">{{ q.categoryName }}</el-tag>
              <span>{{ q.createdAt }}</span>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { statsApi } from '@/api'

const router = useRouter()

const stats = ref({ cards: {}, trend: [], distribution: [], latest: [], pending: [] })
const trendRef = ref(null)
const pieRef = ref(null)
let trendChart = null
let pieChart = null

const latest = computed(() => stats.value.latest || [])

const cards = computed(() => {
  const c = stats.value.cards || {}
  return [
    {
      label: '文章总数',
      value: c.articleTotal ?? '-',
      extra: `已发布 ${c.publishedCount ?? 0} · 草稿 ${c.draftCount ?? 0}`,
      icon: 'Document',
      color: '#16796b',
      bg: '#e6f4f1',
    },
    {
      label: '累计阅读量',
      value: (c.viewTotal ?? 0).toLocaleString(),
      extra: `收藏 ${c.favoriteTotal ?? 0} 次`,
      icon: 'View',
      color: '#2f8fd8',
      bg: '#e8f2fb',
    },
    {
      label: '待审核问答',
      value: c.pendingCount ?? 0,
      extra: `问答总数 ${c.questionTotal ?? 0}`,
      icon: 'ChatDotRound',
      color: '#e8833a',
      bg: '#fdf1e6',
    },
    {
      label: 'AIGC 素材',
      value: c.aiAssetTotal ?? 0,
      extra: `分类 ${c.categoryCount ?? 0} 个 · 用户 ${c.userTotal ?? 0} 位`,
      icon: 'MagicStick',
      color: '#7a5af8',
      bg: '#efeafd',
    },
  ]
})

function renderTrend() {
  if (!trendRef.value) return
  if (!trendChart) trendChart = echarts.init(trendRef.value)
  const data = stats.value.trend || []
  trendChart.setOption({
    grid: { top: 40, left: 48, right: 48, bottom: 32 },
    tooltip: { trigger: 'axis' },
    legend: { data: ['新增文章', '阅读量'], top: 0, right: 0, itemWidth: 12, itemHeight: 8 },
    xAxis: {
      type: 'category',
      data: data.map((d) => d.date),
      axisLine: { lineStyle: { color: '#d6e3e0' } },
      axisLabel: { color: '#6b7c79' },
    },
    yAxis: [
      {
        type: 'value',
        name: '篇',
        splitLine: { lineStyle: { color: '#eef4f3' } },
        axisLabel: { color: '#6b7c79' },
      },
      {
        type: 'value',
        name: '次',
        splitLine: { show: false },
        axisLabel: { color: '#6b7c79' },
      },
    ],
    series: [
      {
        name: '新增文章',
        type: 'bar',
        barWidth: 16,
        itemStyle: { color: '#16796b', borderRadius: [6, 6, 0, 0] },
        data: data.map((d) => d.articles),
      },
      {
        name: '阅读量',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbolSize: 7,
        itemStyle: { color: '#2f8fd8' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(47,143,216,0.28)' },
            { offset: 1, color: 'rgba(47,143,216,0.02)' },
          ]),
        },
        data: data.map((d) => d.views),
      },
    ],
  })
}

function renderPie() {
  if (!pieRef.value) return
  if (!pieChart) pieChart = echarts.init(pieRef.value)
  const data = stats.value.distribution || []
  pieChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} 篇 ({d}%)' },
    color: ['#16796b', '#2f8fd8', '#e8833a', '#7a5af8', '#4bb3a5', '#d9534f'],
    series: [
      {
        type: 'pie',
        // 该卡片仅占 1/3 宽，圆环不宜过大，否则外置标签会被卡片边界裁切
        radius: ['38%', '56%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        // 卡片仅占 1/3 宽：圆环收小给标签让位，并显式指定标签宽度 +
        // overflow:'break'，否则最左侧的"妇幼保健"会被 ECharts 截成"妇幼…"
        label: {
          formatter: '{b}\n{c} 篇',
          color: '#4a5c59',
          fontSize: 11,
          lineHeight: 15,
          width: 56,
          overflow: 'break',
        },
        labelLine: { length: 6, length2: 10 },
        data,
      },
    ],
  })
}

function onResize() {
  trendChart?.resize()
  pieChart?.resize()
}

async function load() {
  const { data } = await statsApi.overview()
  stats.value = data
  await nextTick()
  renderTrend()
  renderPie()
}

onMounted(() => {
  load()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  trendChart?.dispose()
  pieChart?.dispose()
})
</script>

<style scoped>
.mt {
  margin-top: 16px;
}

.stat-card {
  display: flex;
  gap: 14px;
  align-items: center;
  background: #fff;
  border-radius: var(--hk-radius);
  box-shadow: var(--hk-shadow);
  padding: 18px;
  margin-bottom: 16px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  flex-shrink: 0;
}

.stat-label {
  margin: 0;
  font-size: 13px;
  color: var(--hk-text-sub);
}

.stat-value {
  margin: 4px 0 2px;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
}

.stat-extra {
  margin: 0;
  font-size: 12px;
  color: #9aa8a5;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.card-head h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.hint {
  font-size: 12px;
  color: #9aa8a5;
}

.chart {
  width: 100%;
  height: 300px;
}

.empty-block {
  height: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #9aa8a5;
  font-size: 13px;
}

.empty-block .el-icon {
  font-size: 30px;
  color: #c2d6d2;
}

.pending-item {
  padding: 12px;
  border-radius: 10px;
  background: #f8fbfa;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.15s;
  border: 1px solid transparent;
}

.pending-item:hover {
  border-color: var(--hk-primary);
  background: var(--hk-primary-light);
}

.pending-title {
  font-size: 14px;
  margin-bottom: 6px;
  color: var(--hk-text);
}

.pending-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #9aa8a5;
}
</style>
