import request from './request'

/* 认证 */
export const authApi = {
  login: (data) => request.post('/auth/login', data),
  register: (data) => request.post('/auth/register', data),
  profile: () => request.get('/auth/profile'),
}

/* 文章 */
export const articleApi = {
  list: (params) => request.get('/articles', { params }),
  detail: (id) => request.get(`/articles/${id}`),
  create: (data) => request.post('/articles', data),
  update: (id, data) => request.put(`/articles/${id}`, data),
  setStatus: (id, status) => request.patch(`/articles/${id}/status`, { status }),
  remove: (id) => request.delete(`/articles/${id}`),
}

/* 分类 */
export const categoryApi = {
  list: () => request.get('/categories'),
  create: (data) => request.post('/categories', data),
  update: (id, data) => request.put(`/categories/${id}`, data),
  remove: (id) => request.delete(`/categories/${id}`),
}

/* 问答 */
export const questionApi = {
  list: (params) => request.get('/questions', { params }),
  answer: (id, answer) => request.post(`/questions/${id}/answer`, { answer }),
  review: (id, status) => request.patch(`/questions/${id}/review`, { status }),
}

/* 素材 */
export const assetApi = {
  list: (params) => request.get('/assets', { params }),
  create: (data) => request.post('/assets', data),
}

/* 统计 */
export const statsApi = {
  overview: () => request.get('/stats/overview'),
}

/* 用户 */
export const userApi = {
  list: (params) => request.get('/users', { params }),
  setStatus: (id, status) => request.patch(`/users/${id}/status`, { status }),
}
