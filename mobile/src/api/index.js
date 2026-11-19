import { get, post, patch, del } from './request'

export const authApi = {
  login: (data) => post('/auth/login', data),
  profile: () => get('/auth/profile'),
}

export const articleApi = {
  list: (params) => get('/articles', params),
  detail: (id) => get(`/articles/${id}`),
}

export const categoryApi = {
  list: () => get('/categories'),
}

export const questionApi = {
  list: (params) => get('/questions', params),
  create: (data) => post('/questions', data),
}

export const favoriteApi = {
  list: (params) => get('/favorites', params),
  add: (articleId) => post('/favorites', { articleId }),
  remove: (articleId) => del(`/favorites/${articleId}`),
}

export const assetApi = {
  list: (params) => get('/assets', params),
}
