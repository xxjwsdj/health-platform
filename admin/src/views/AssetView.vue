<template>
  <div>
    <h2 class="hk-page-title">AIGC 素材库</h2>
    <p class="hk-page-desc">
      所有 AI 生成素材在此登记，包含提示词、工具、授权说明与体积，可逐条追溯；页面每处素材均带可见「AI 生成」标识。
    </p>

    <div class="hk-card">
      <div class="hk-toolbar">
        <el-radio-group v-model="type" @change="fetchList">
          <el-radio-button label="">全部</el-radio-button>
          <el-radio-button label="image">图片</el-radio-button>
          <el-radio-button label="audio">音频</el-radio-button>
        </el-radio-group>
        <div class="grow" />
        <el-tag type="success" effect="plain">
          <el-icon><MagicStick /></el-icon>
          共 {{ list.length }} 项素材
        </el-tag>
      </div>

      <el-row v-loading="loading" :gutter="16">
        <el-col v-for="item in list" :key="item.id" :xs="24" :sm="12" :md="8" :lg="6">
          <div class="asset-card">
            <div class="asset-media">
              <img v-if="item.type === 'image'" :src="item.url" :alt="item.name" />
              <div v-else class="audio-media">
                <el-icon><Microphone /></el-icon>
                <span>实时语音合成</span>
              </div>
              <span class="hk-ai-badge">{{ item.aiLabel }}</span>
            </div>

            <div class="asset-body">
              <div class="asset-name">{{ item.name }}</div>
              <div class="asset-tags">
                <el-tag size="small" :type="item.type === 'image' ? 'success' : 'warning'" effect="plain">
                  {{ item.type === 'image' ? '图片 · WebP' : '音频 · TTS' }}
                </el-tag>
                <el-tag size="small" effect="plain">{{ item.sizeKb ? item.sizeKb + ' KB' : '无文件' }}</el-tag>
              </div>
              <p class="asset-tool">工具：{{ item.tool }}</p>
              <el-collapse>
                <el-collapse-item title="查看生成提示词 / 授权">
                  <p class="asset-line"><b>提示词：</b>{{ item.prompt || '—' }}</p>
                  <p class="asset-line"><b>种子：</b>{{ item.seed || '—' }}</p>
                  <p class="asset-line"><b>授权：</b>{{ item.license || '—' }}</p>
                  <p class="asset-line"><b>登记时间：</b>{{ item.createdAt }}</p>
                </el-collapse-item>
              </el-collapse>
            </div>
          </div>
        </el-col>
      </el-row>

      <el-empty v-if="!loading && !list.length" description="暂无素材" />
    </div>

    <div class="hk-card mt">
      <h3 class="sub-title">素材使用规范</h3>
      <ul class="rules">
        <li>图片统一压缩为 WebP（质量 82），单张控制在 100 KB 以内；音频统一 96 kbps MP3。</li>
        <li>每处 AIGC 素材在页面均显示「AI 生成」角标，不得隐藏或裁切。</li>
        <li>提示词、工具、授权、体积记录于 <code>docs/06-素材来源与授权清单.md</code> 与 <code>docs/prompts.md</code>。</li>
        <li>AI 配音使用浏览器内置 Web Speech API 实时合成，不引入第三方音频文件，规避版权风险。</li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { assetApi } from '@/api'

const loading = ref(false)
const list = ref([])
const type = ref('')

async function fetchList() {
  loading.value = true
  try {
    const params = type.value ? { type: type.value } : {}
    const { data } = await assetApi.list(params)
    list.value = data
  } catch (e) { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.asset-card {
  background: #fff;
  border: 1px solid var(--hk-border);
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 16px;
  transition: all 0.18s;
}

.asset-card:hover {
  box-shadow: var(--hk-shadow);
  transform: translateY(-2px);
}

.asset-media {
  position: relative;
  height: 150px;
  background: #f1f6f5;
}

.asset-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.audio-media {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--hk-primary);
  background: linear-gradient(135deg, #e6f4f1, #d9ebe8);
  font-size: 13px;
}

.audio-media .el-icon {
  font-size: 30px;
}

.asset-body {
  padding: 12px 14px;
}

.asset-name {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 8px;
}

.asset-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}

.asset-tool {
  font-size: 12px;
  color: var(--hk-text-sub);
  margin: 0 0 4px;
}

.asset-line {
  font-size: 12px;
  color: var(--hk-text-sub);
  line-height: 1.7;
  margin: 4px 0;
  word-break: break-all;
}

.mt {
  margin-top: 16px;
}

.sub-title {
  margin: 0 0 12px;
  font-size: 15px;
}

.rules {
  margin: 0;
  padding-left: 20px;
  color: var(--hk-text-sub);
  font-size: 13px;
  line-height: 2;
}

code {
  background: #f2f7f6;
  padding: 1px 6px;
  border-radius: 4px;
  color: #16796b;
}
</style>
