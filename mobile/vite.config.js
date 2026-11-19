import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

export default defineConfig({
  plugins: [uni()],
  server: {
    port: 5174,
    // 只代理后端 AIGC 素材目录，避免与 H5 构建产物的 /assets/* 命名冲突
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
      '/assets/images': { target: 'http://localhost:3000', changeOrigin: true },
      '/assets/audio': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
})
