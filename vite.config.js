import { execSync } from 'child_process'
import process from 'process'
import fs from 'fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf-8'))
const gitHash = (() => {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'unknown'
  }
})()

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_BUILD__: JSON.stringify(gitHash),
    // 'production' | 'preview' on Vercel, 'development' locally
    __DEPLOY_ENV__: JSON.stringify(process.env.VERCEL_ENV ?? 'development'),
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
})
