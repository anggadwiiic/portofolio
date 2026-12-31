import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { checkContent, source } from './scripts/content.mjs'

function validatePreview() {
  try {
    checkContent()
    return true
  } catch (error) {
    console.error(error.message)
    return false
  }
}

const contentChecks = {
  name: 'portfolio-content',
  buildStart() {
    if (this.meta.watchMode === false) checkContent()
  },
  configureServer(server) {
    validatePreview()
    server.watcher.add(source)
  },
  handleHotUpdate({ file, server }) {
    if (resolve(file) !== source) return
    if (validatePreview()) server.ws.send({ type: 'full-reload' })
    return []
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), contentChecks],
  publicDir: false,
  build: {
    license: { fileName: 'licenses.txt' },
  },
  server: {
    host: '127.0.0.1',
    fs: {
      deny: [
        '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml',
        '**/.git/**', '**/.agents/**', '**/.codex/**', '**/*.[mM][dD]',
        '**/assets/**', '**/scripts/**', '**/tests/**',
      ],
    },
  },
})
