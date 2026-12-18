import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue2'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ command }) => ({
  // GitHub Pages serves the site from /vue-example/
  base: command === 'build' ? '/vue-example/' : '/',
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  server: { port: 8080 },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['test/unit/**/*.spec.js'],
    setupFiles: ['test/unit/setup.js'],
    alias: { zinggrid: fileURLToPath(new URL('./test/unit/zinggrid-stub.js', import.meta.url)) }
  }
}))
