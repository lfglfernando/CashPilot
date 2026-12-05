
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import fs from 'node:fs'

const hasLocalCertificates = fs.existsSync('./localhost.key') && fs.existsSync('./localhost.pem')
const apiProxy = { target: 'http://localhost:5241', changeOrigin: true }

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    https: hasLocalCertificates ? {
      key: fs.readFileSync('./localhost.key'),
      cert: fs.readFileSync('./localhost.pem'),

    } : undefined,
    proxy: {
      '/api': apiProxy,
      '/auth': apiProxy,
      '/profile/me': apiProxy,
      '/transaction/': apiProxy,
      '/transcat/': apiProxy,
    },
  },
})
