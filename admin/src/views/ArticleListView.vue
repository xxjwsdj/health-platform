<template>
  <div>
    <h2 class="hk-page-title">文章管理</h2>
    <p class="hk-page-desc">
      科普内容的创建、编辑、发布与下架；封面来自 AIGC 素材库，自动附「AI 生成」标识与医学免责声明。
    </p>

    <div class="hk-card">
      <div class="hk-toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="搜索标题 / 摘要 / 标签"
          :prefix-icon="Search"
          clearable
          style="width: 240px"
          @keyup.enter="reload"
        />
        <el-select v-model="query.categoryId" placeholder="全部分类" clearable style="width: 150px">
          <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-select v-model="query.status" style="width: 140px">
          <el-option label="全部状态" value="all" />
          <el-option label="已发布" value="published" />
          <el-option label="草稿" value="draft" />
          <el-option label="已下架" value="offline" />
        </el-select>
        <el-select v-model="query.sort" style="width: 130px">
          <el-option label="最新发布" value="latest" />
          <el-option label="最多阅读" value="hottest" />
          <el-option label="最早发布" value="oldest" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="reload">查询</el-button>
        <el-button :icon="Refresh" @click="resetQuery">重置</el-button>
        <div class="grow" />
        <el-button type="primary" :icon="Plus" @click="openCreate">新增文章</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column label="封面" width="96">
          <template #default="{ row }">
            <div class="cover-wrap">
              <img v-if="row.cover" :src="row.cover" class="cover" alt="封面" />
              <div v-else class="hk-empty-cover">📄</div>
              <span v-if="row.isAiCover" class="hk-ai-badge">AI</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="标题" min-width="230">
          <template #default="{ row }">
            <div class="title-cell">
              <span class="title" @click="openPreview(row)">{{ row.title }}</span>
              <div class="tags">
                <el-tag v-for="t in splitTags(row.tags)" :key="t" size="small" effect="plain">{{ t }}</el-tag>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="categoryName" label="分类" width="110" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="viewCount" label="阅读" width="80" align="right" />
        <el-table-column prop="favoriteCount" label="收藏" width="80" align="right" />
        <el-table-column label="发布时间" width="165">
          <template #default="{ row }">{{ row.publishedAt || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openPreview(row)">预览</el-button>
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="warning" size="small" @click="toggleStatus(row)">
              {{ row.status === 'published' ? '下架' : '发布' }}
            </el-button>
            <el-button link type="danger" size="small" @click="removeArticle(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="reload"
          @current-change="fetchList"
        />
      </div>
    </div>

    <!-- 新增 / 编辑抽屉 -->
    <el-drawer
      v-model="drawerVisible"
      :title="editing ? '编辑文章' : '新增科普文章'"
      size="640px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-position="top">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" maxlength="200" show-word-limit placeholder="例如：高血压患者的一天" />
        </el-form-item>
        <el-form-item label="摘要" prop="summary">
          <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="500" show-word-limit />
        </el-form-item>
        <el-row :gutter="14">
          <el-col :span="12">
            <el-form-item label="分类" prop="categoryId">
              <el-select v-model="form.categoryId" placeholder="请选择" style="width: 100%">
                <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="发布状态" prop="status">
              <el-select v-model="form.status" style="width: 100%">
                <el-option label="草稿" value="draft" />
                <el-option label="立即发布" value="published" />
                <el-option label="已下架" value="offline" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="封面素材（AIGC 素材库）" prop="cover">
          <el-select v-model="form.cover" placeholder="选择 AI 生成封面" clearable style="width: 100%">
            <el-option v-for="img in imageAssets" :key="img.url" :label="img.name" :value="img.url" />
          </el-select>
          <div v-if="form.cover" class="cover-preview">
            <img :src="form.cover" alt="封面预览" />
            <span class="hk-ai-badge">AI 生成</span>
          </div>
          <div class="form-tip">
            <span class="hk-ai-inline">🤖 AIGC 素材</span>
            选择后自动写入「AI 生成」可见标识与素材溯源信息。
          </div>
        </el-form-item>
        <el-form-item label="标签（逗号分隔）">
          <el-input v-model="form.tags" placeholder="高血压,家庭血压监测,限盐" />
        </el-form-item>
        <el-form-item label="内容来源 / 参考文献">
          <el-input v-model="form.source" placeholder="如：《中国高血压防治指南（2024 年修订版）》" />
        </el-form-item>
        <el-form-item label="正文（支持 Markdown）" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="12" placeholder="请输入科普正文…" />
        </el-form-item>
      </el-form>

      <div class="hk-disclaimer">
        提交前请确认：内容仅为健康知识科普，不含诊断结论、处方或具体用药剂量建议；
        系统会自动附加免责声明，AIGC 封面会附带可见标识。
      </div>

      <template #footer>
        <el-button @click="drawerVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>
      </template>
    </el-drawer>

    <!-- 预览对话框 -->
    <el-dialog v-model="previewVisible" title="文章预览" width="720px" top="6vh">
      <div v-if="preview" class="preview">
        <div class="preview-cover">
          <img v-if="preview.cover" :src="preview.cover" alt="封面" />
          <span v-if="preview.isAiCover" class="hk-ai-badge">AI 生成 · 仅作示意</span>
        </div>
        <h2>{{ preview.title }}</h2>
        <div class="preview-meta">
          <el-tag size="small">{{ preview.categoryName }}</el-tag>
          <span>阅读 {{ preview.viewCount }}</span>
          <span>收藏 {{ preview.favoriteCount }}</span>
          <span>{{ preview.publishedAt || '未发布' }}</span>
        </div>
        <p class="preview-summary">{{ preview.summary }}</p>
        <pre class="preview-content">{{ preview.content }}</pre>
        <p v-if="preview.source" class="preview-source">参考来源：{{ preview.source }}</p>
        <div class="hk-disclaimer">{{ preview.disclaimer }}</div>
      </div>
      <template #footer>
        <el-button @click="previewVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import { articleApi, categoryApi, assetApi } from '@/api'

const loading = ref(false)
const saving = ref(false)
const list = ref([])
const total = ref(0)
const categories = ref([])
const imageAssets = ref([])

const query = reactive({ page: 1, pageSize: 10, keyword: '', categoryId: '', status: 'all', sort: 'latest' })

const formRef = ref()
const drawerVisible = ref(false)
const editing = ref(false)
const editingId = ref(null)
const emptyForm = () => ({
  title: '', summary: '', content: '', cover: '', categoryId: '', tags: '', source: '', status: 'draft',
})
const form = reactive(emptyForm())
const formRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入正文', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
}

const previewVisible = ref(false)
const preview = ref(null)

function statusText(s) {
  return { published: '已发布', draft: '草稿', offline: '已下架' }[s] || s
}
function statusType(s) {
  return { published: 'success', draft: 'info', offline: 'danger' }[s] || 'info'
}
function splitTags(tags) {
  return (tags || '').split(/[,，]/).map((t) => t.trim()).filter(Boolean).slice(0, 3)
}

async function fetchList() {
  loading.value = true
  try {
    const params = {
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
      sort: query.sort,
    }
    if (query.keyword) params.keyword = query.keyword
    if (query.categoryId) params.categoryId = query.categoryId
    const { data, meta } = await articleApi.list(params)
    list.value = data
    total.value = meta?.total ?? data.length
  } catch (e) {
    /* 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

function reload() {
  query.page = 1
  fetchList()
}

function resetQuery() {
  Object.assign(query, { page: 1, pageSize: 10, keyword: '', categoryId: '', status: 'all', sort: 'latest' })
  fetchList()
}

async function loadOptions() {
  try {
    const [cats, assets] = await Promise.all([categoryApi.list(), assetApi.list({ type: 'image' })])
    categories.value = cats.data
    imageAssets.value = assets.data
  } catch (e) { /* 拦截器已提示 */ }
}

function openCreate() {
  editing.value = false
  editingId.value = null
  Object.assign(form, emptyForm())
  drawerVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row) {
  try {
    const { data } = await articleApi.detail(row.id)
    editing.value = true
    editingId.value = row.id
    Object.assign(form, {
      title: data.title,
      summary: data.summary,
      content: data.content,
      cover: data.cover,
      categoryId: data.categoryId,
      tags: data.tags,
      source: data.source,
      status: data.status,
    })
    drawerVisible.value = true
    formRef.value?.clearValidate()
  } catch (e) { /* 拦截器已提示 */ }
}

async function submitForm() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    if (editing.value) await articleApi.update(editingId.value, { ...form })
    else await articleApi.create({ ...form })
    ElMessage.success(editing.value ? '文章已更新' : '文章已创建')
    drawerVisible.value = false
    fetchList()
  } catch (e) {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function toggleStatus(row) {
  const next = row.status === 'published' ? 'offline' : 'published'
  const action = next === 'published' ? '发布' : '下架'
  try {
    await ElMessageBox.confirm(`确定${action}《${row.title}》吗？`, '提示', { type: 'warning' })
    await articleApi.setStatus(row.id, next)
    ElMessage.success(`已${action}`)
    fetchList()
  } catch (e) { /* 取消或失败 */ }
}

async function removeArticle(row) {
  try {
    await ElMessageBox.confirm(`删除后不可恢复，确定删除《${row.title}》吗？`, '危险操作', {
      type: 'warning', confirmButtonText: '确定删除', confirmButtonClass: 'el-button--danger',
    })
    await articleApi.remove(row.id)
    ElMessage.success('已删除')
    fetchList()
  } catch (e) { /* 取消或失败 */ }
}

async function openPreview(row) {
  try {
    const { data } = await articleApi.detail(row.id)
    preview.value = data
    previewVisible.value = true
  } catch (e) { /* 拦截器已提示 */ }
}

onMounted(() => {
  loadOptions()
  fetchList()
})
</script>

<style scoped>
.cover-wrap {
  position: relative;
  width: 64px;
  height: 48px;
}
.cover {
  width: 64px;
  height: 48px;
  object-fit: cover;
  border-radius: 6px;
}
.title-cell {
  line-height: 1.5;
}
.title {
  cursor: pointer;
  color: var(--hk-primary);
  font-weight: 500;
}
.title:hover {
  text-decoration: underline;
}
.tags {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  flex-wrap: wrap;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}
.cover-preview {
  position: relative;
  margin-top: 10px;
  width: 160px;
}
.cover-preview img {
  width: 160px;
  height: 100px;
  object-fit: cover;
  border-radius: 8px;
}
.form-tip {
  margin-top: 8px;
  font-size: 12px;
  color: var(--hk-text-sub);
}
.preview-cover {
  position: relative;
  margin-bottom: 16px;
}
.preview-cover img {
  width: 100%;
  height: 240px;
  object-fit: cover;
  border-radius: 10px;
}
.preview h2 {
  margin: 0 0 10px;
}
.preview-meta {
  display: flex;
  gap: 14px;
  align-items: center;
  color: var(--hk-text-sub);
  font-size: 13px;
  margin-bottom: 14px;
}
.preview-summary {
  background: var(--hk-primary-light);
  padding: 12px 14px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.7;
}
.preview-content {
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.9;
  max-height: 320px;
  overflow-y: auto;
  background: #f8fbfa;
  padding: 14px;
  border-radius: 8px;
}
.preview-source {
  font-size: 12px;
  color: var(--hk-text-sub);
}
</style>
