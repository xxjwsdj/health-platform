import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_API_PROXY || 'http://localhost:3000'
  // 只代理后端真实存在的 AIGC 素材子目录，不能代理整个 '/assets' 前缀：
  // Vite 自身构建产物位于 /assets/index-*.js、/assets/index-*.css、/assets/vue-*.js，
  // 若前缀过宽，这些请求会被转发到 Express（只托管 assets/images）而全部 404。
  const proxy = {
    '/api': { target, changeOrigin: true },
    '/assets/images': { target, changeOrigin: true },
    '/assets/audio': { target, changeOrigin: true },
  }

  return {
    plugins: [vue()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 5173, open: false, proxy },
    preview: { port: 4173, proxy },
    build: {
      outDir: 'dist',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            vue: ['vue', 'vue-router', 'pinia'],
            elementPlus: ['element-plus', '@element-plus/icons-vue'],
            echarts: ['echarts'],
          },
        },
      },
    },
  }
})
