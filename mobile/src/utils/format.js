/** 移动端通用工具（与 PC 端命名/口径保持一致） */
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000/api/v1'
export const API_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, '')

/** AIGC 素材：把接口返回的相对路径拼成可访问的绝对地址 */
export function assetUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return API_ORIGIN + (path.startsWith('/') ? path : `/${path}`)
}

export function formatDate(str) {
  if (!str) return ''
  return String(str).slice(0, 10)
}

export function splitTags(tags) {
  return String(tags || '')
    .split(/[,，]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 3)
}

/** 把 Markdown 正文转成适合语音朗读的纯文本 */
export function stripMarkdown(md) {
  return String(md || '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\n{2,}/g, '\n')
    .trim()
}

/** 按 Markdown 标题把正文切成段落，便于移动端排版 */
export function contentBlocks(md) {
  return String(md || '')
    .split('\n')
    .map((line) => {
      const s = line.trim()
      if (!s) return { type: 'gap', text: '' }
      if (/^##\s+/.test(s)) return { type: 'h2', text: s.replace(/^##\s+/, '') }
      if (/^#\s+/.test(s)) return { type: 'h1', text: s.replace(/^#\s+/, '') }
      if (/^>\s*/.test(s)) return { type: 'quote', text: s.replace(/^>\s*/, '') }
      if (/^[-*]\s+/.test(s)) return { type: 'li', text: s.replace(/^[-*]\s+/, '') }
      return { type: 'p', text: s.replace(/\*\*/g, '') }
    })
}
