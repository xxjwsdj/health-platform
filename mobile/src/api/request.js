/**
 * 统一请求封装（uni.request Promise 化）
 * 与 PC 端共用同一套 { code, message, data, meta } 与错误口径；
 * token 统一存储键 hk_token，401 统一清理并提示。
 */
import { API_BASE } from '../utils/format'

export const TOKEN_KEY = 'hk_token'
export const USER_KEY = 'hk_user'

function request({ url, method = 'GET', data = {} }) {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync(TOKEN_KEY)
    const header = { 'Content-Type': 'application/json' }
    if (token) header.Authorization = `Bearer ${token}`

    uni.request({
      url: API_BASE + url,
      method,
      data,
      header,
      timeout: 15000,
      success: (res) => {
        const body = res.data || {}
        if (body.code === 0) {
          resolve({ data: body.data, meta: body.meta || null, message: body.message })
          return
        }
        if (body.code === 40101) {
          uni.removeStorageSync(TOKEN_KEY)
          uni.removeStorageSync(USER_KEY)
          uni.showToast({ title: '请先登录', icon: 'none' })
        } else {
          uni.showToast({ title: body.message || '请求失败', icon: 'none' })
        }
        reject(new Error(body.message || '请求失败'))
      },
      fail: (err) => {
        uni.showToast({ title: '网络异常，请确认后端已启动', icon: 'none' })
        reject(new Error(err.errMsg || 'network error'))
      },
    })
  })
}

export const get = (url, data) => request({ url, data })
export const post = (url, data) => request({ url, method: 'POST', data })
export const put = (url, data) => request({ url, method: 'PUT', data })
export const patch = (url, data) => request({ url, method: 'PATCH', data })
export const del = (url, data) => request({ url, method: 'DELETE', data })

export default request
