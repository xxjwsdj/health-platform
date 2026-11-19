import axios from 'axios'
import { ElMessage } from 'element-plus'

export const TOKEN_KEY = 'hk_token'
export const USER_KEY = 'hk_user'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api/v1',
  timeout: 15000,
})

// 请求拦截：统一携带 JWT
request.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/**
 * 响应拦截：统一解析 { code, message, data, meta }
 * 成功返回 { data, meta, message }，业务组件无需重复判断 code
 */
request.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body && typeof body.code === 'number') {
      if (body.code === 0) {
        return { data: body.data, meta: body.meta ?? null, message: body.message }
      }
      ElMessage.error(body.message || '请求失败')
      return Promise.reject(new Error(body.message || '请求失败'))
    }
    return { data: body, meta: null, message: 'ok' }
  },
  (error) => {
    const status = error.response?.status
    const body = error.response?.data || {}
    let message = body.message
    if (!message) {
      if (status === 401) message = '登录已过期，请重新登录'
      else if (status === 403) message = '权限不足'
      else if (status === 429) message = '操作过于频繁，请稍后再试'
      else message = '网络异常，请确认后端服务已启动（http://localhost:3000）'
    }
    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      if (!window.location.pathname.startsWith('/login')) window.location.replace('/login')
    }
    ElMessage.error(message)
    return Promise.reject(new Error(message))
  }
)

export default request
