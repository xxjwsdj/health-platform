<template>
  <div>
    <h2 class="hk-page-title">分类管理</h2>
    <p class="hk-page-desc">科普内容分类维护；分类下仍有文章时不允许删除，避免产生孤立数据。</p>

    <div class="hk-card">
      <div class="hk-toolbar">
        <div class="grow" />
        <el-button type="primary" :icon="Plus" @click="openCreate">新增分类</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe>
        <el-table-column label="图标" width="80" align="center">
          <template #default="{ row }"><span class="icon">{{ row.icon }}</span></template>
        </el-table-column>
        <el-table-column prop="name" label="分类名称" width="150" />
        <el-table-column prop="slug" label="英文标识" width="150">
          <template #default="{ row }"><code>{{ row.slug }}</code></template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="240" show-overflow-tooltip />
        <el-table-column prop="articleCount" label="已发布文章" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="row.articleCount ? 'success' : 'info'" size="small" effect="plain">
              {{ row.articleCount }} 篇
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="visible" :title="editing ? '编辑分类' : '新增分类'" width="500px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="图标" prop="icon">
          <el-input v-model="form.icon" maxlength="4" style="width: 90px" placeholder="🩺" />
          <span class="tip">建议使用 emoji，如 🩺 💊 🥗 🧠 🤱 🚑</span>
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" maxlength="32" placeholder="如：慢病管理" />
        </el-form-item>
        <el-form-item label="英文标识" prop="slug">
          <el-input v-model="form.slug" maxlength="32" placeholder="如：chronic（小写字母/数字/短横线）" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" maxlength="255" show-word-limit />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sortOrder" :min="0" :max="999" />
          <span class="tip">数字越小越靠前</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { categoryApi } from '@/api'

const loading = ref(false)
const saving = ref(false)
const list = ref([])
const visible = ref(false)
const editing = ref(false)
const editingId = ref(null)
const formRef = ref()

const emptyForm = () => ({ name: '', slug: '', icon: '📚', description: '', sortOrder: 99 })
const form = reactive(emptyForm())
const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  slug: [
    { required: true, message: '请输入英文标识', trigger: 'blur' },
    { pattern: /^[a-z0-9-]{2,32}$/, message: '只能是小写字母、数字或短横线', trigger: 'blur' },
  ],
}

async function fetchList() {
  loading.value = true
  try {
    const { data } = await categoryApi.list()
    list.value = data
  } catch (e) { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = false
  editingId.value = null
  Object.assign(form, emptyForm())
  visible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row) {
  editing.value = true
  editingId.value = row.id
  Object.assign(form, {
    name: row.name, slug: row.slug, icon: row.icon,
    description: row.description, sortOrder: row.sortOrder,
  })
  visible.value = true
  formRef.value?.clearValidate()
}

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    if (editing.value) await categoryApi.update(editingId.value, { ...form })
    else await categoryApi.create({ ...form })
    ElMessage.success('保存成功')
    visible.value = false
    fetchList()
  } catch (e) { /* 拦截器已提示 */ } finally {
    saving.value = false
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(`确定删除分类「${row.name}」吗？`, '提示', { type: 'warning' })
    await categoryApi.remove(row.id)
    ElMessage.success('已删除')
    fetchList()
  } catch (e) { /* 取消或冲突提示已由拦截器处理 */ }
}

onMounted(fetchList)
</script>

<style scoped>
.icon {
  font-size: 20px;
}
.tip {
  margin-left: 10px;
  font-size: 12px;
  color: #9aa8a5;
}
code {
  background: #f2f7f6;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  color: #16796b;
}
</style>
