<template>
  <div>
    <h2 class="hk-page-title">用户管理</h2>
    <p class="hk-page-desc">
      账号列表（手机号已脱敏、密码哈希永不返回）。仅系统管理员可启用 / 禁用账号。
    </p>

    <div class="hk-card">
      <div class="hk-toolbar">
        <el-input
          v-model="keyword"
          placeholder="搜索用户名 / 昵称"
          :prefix-icon="Search"
          clearable
          style="width: 220px"
          @keyup.enter="reload"
        />
        <el-select v-model="role" placeholder="全部角色" clearable style="width: 140px" @change="reload">
          <el-option label="管理员" value="admin" />
          <el-option label="编辑" value="editor" />
          <el-option label="普通用户" value="user" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="reload">查询</el-button>
        <div class="grow" />
        <el-tag type="info" effect="plain">共 {{ total }} 位用户</el-tag>
      </div>

      <el-table v-loading="loading" :data="list" border stripe>
        <el-table-column prop="id" label="#" width="60" align="center" />
        <el-table-column label="用户" min-width="180">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="30">{{ (row.nickname || row.username).slice(0, 1) }}</el-avatar>
              <div>
                <div class="nick">{{ row.nickname }}</div>
                <div class="uname">@{{ row.username }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="角色" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="roleType(row.role)" size="small">{{ roleText(row.role) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号（脱敏）" width="150" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'" size="small">
              {{ row.status ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="注册时间" width="170" />
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button
              link
              :type="row.status ? 'danger' : 'success'"
              size="small"
              :disabled="row.role === 'admin'"
              @click="toggle(row)"
            >
              {{ row.status ? '禁用' : '启用' }}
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
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { userApi } from '@/api'

const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const role = ref('')

const roleText = (r) => ({ admin: '管理员', editor: '编辑', user: '普通用户' }[r] || r)
const roleType = (r) => ({ admin: 'danger', editor: 'warning', user: 'info' }[r] || 'info')

async function fetchList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (keyword.value) params.keyword = keyword.value
    if (role.value) params.role = role.value
    const { data, meta } = await userApi.list(params)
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

async function toggle(row) {
  const next = row.status ? 0 : 1
  try {
    await ElMessageBox.confirm(
      `确定${next ? '启用' : '禁用'}用户「${row.nickname}」吗？`,
      '提示',
      { type: 'warning' }
    )
    await userApi.setStatus(row.id, next)
    ElMessage.success('状态已更新')
    fetchList()
  } catch (e) { /* 取消或失败 */ }
}

onMounted(fetchList)
</script>

<style scoped>
.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}
.nick {
  font-size: 14px;
}
.uname {
  font-size: 12px;
  color: #9aa8a5;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}
</style>
