<template>
  <div>
    <h2 class="hk-page-title">问答审核</h2>
    <p class="hk-page-desc">
      审核公众提问并给出科普性答复。系统会在答复末尾自动追加免责声明，避免被误读为诊疗建议。
    </p>

    <div class="hk-card">
      <div class="hk-toolbar">
        <el-radio-group v-model="status" @change="reload">
          <el-radio-button label="all">全部</el-radio-button>
          <el-radio-button label="pending">待审核</el-radio-button>
          <el-radio-button label="answered">已答复</el-radio-button>
          <el-radio-button label="rejected">已驳回</el-radio-button>
        </el-radio-group>
        <div class="grow" />
        <el-button :icon="Refresh" @click="fetchList">刷新</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe>
        <el-table-column prop="id" label="#" width="60" align="center" />
        <el-table-column label="问题" min-width="260">
          <template #default="{ row }">
            <div class="q-title" @click="openAnswer(row)">{{ row.title }}</div>
            <div class="q-content">{{ row.content }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="askerName" label="提问人" width="120" />
        <el-table-column prop="categoryName" label="分类" width="110" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="提问时间" width="165" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openAnswer(row)">
              {{ row.status === 'answered' ? '查看 / 修改答复' : '答复' }}
            </el-button>
            <el-button
              v-if="row.status === 'answered'"
              link
              type="danger"
              size="small"
              @click="reject(row)"
            >
              驳回
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @size-change="fetchList"
          @current-change="fetchList"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" title="答复健康提问" width="680px" :close-on-click-modal="false">
      <div v-if="current" class="detail">
        <h3>{{ current.title }}</h3>
        <div class="meta">
          <el-tag size="small">{{ current.categoryName }}</el-tag>
          <span>{{ current.askerName }}</span>
          <span>{{ current.createdAt }}</span>
        </div>
        <p class="content">{{ current.content }}</p>

        <el-form label-position="top">
          <el-form-item label="答复内容（科普性说明，不含诊断与用药剂量）">
            <el-input v-model="answerText" type="textarea" :rows="7" maxlength="3000" show-word-limit />
          </el-form-item>
        </el-form>

        <div class="hk-disclaimer">
          提交后将自动追加：以上内容仅为健康知识科普，不能替代医生诊断与治疗，如有不适请及时就医。
        </div>
      </div>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitAnswer">通过并答复</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { questionApi } from '@/api'

const loading = ref(false)
const saving = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const status = ref('all')

const dialogVisible = ref(false)
const current = ref(null)
const answerText = ref('')

const statusText = (s) => ({ pending: '待审核', answered: '已答复', rejected: '已驳回' }[s] || s)
const statusType = (s) => ({ pending: 'warning', answered: 'success', rejected: 'danger' }[s] || 'info')

async function fetchList() {
  loading.value = true
  try {
    const { data, meta } = await questionApi.list({ page: page.value, pageSize: pageSize.value, status: status.value })
    list.value = data
    total.value = meta?.total ?? data.length
  } catch (e) { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}

function reload() {
  page.value = 1
  fetchList()
}

function openAnswer(row) {
  current.value = row
  answerText.value = row.answer || ''
  dialogVisible.value = true
}

async function submitAnswer() {
  if (!answerText.value.trim()) {
    ElMessage.warning('请填写答复内容')
    return
  }
  saving.value = true
  try {
    await questionApi.answer(current.value.id, answerText.value.trim())
    ElMessage.success('答复已提交并对外展示')
    dialogVisible.value = false
    fetchList()
  } catch (e) { /* 拦截器已提示 */ } finally {
    saving.value = false
  }
}

async function reject(row) {
  try {
    await ElMessageBox.confirm('驳回后该问答将不再对外展示，确定继续吗？', '提示', { type: 'warning' })
    await questionApi.review(row.id, 'rejected')
    ElMessage.success('已驳回')
    fetchList()
  } catch (e) { /* 取消或失败 */ }
}

onMounted(fetchList)
</script>

<style scoped>
.q-title {
  font-weight: 500;
  color: var(--hk-primary);
  cursor: pointer;
  margin-bottom: 4px;
}
.q-content {
  font-size: 12px;
  color: var(--hk-text-sub);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}
.detail h3 {
  margin: 0 0 10px;
}
.meta {
  display: flex;
  gap: 14px;
  align-items: center;
  color: var(--hk-text-sub);
  font-size: 13px;
  margin-bottom: 12px;
}
.content {
  background: #f8fbfa;
  padding: 12px 14px;
  border-radius: 8px;
  line-height: 1.8;
  font-size: 14px;
  margin: 0 0 16px;
}
</style>
