import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { checkContent, loadContent, source } from './scripts/content.mjs'
import { portraitPath, publicDocuments, publicMedia, routesFor } from './scripts/routes.mjs'

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Page not found')
}

function developmentPages(server) {
  return async (req, res, next) => {
    const path = req.url.split('?')[0].replace(/\/index\.html$/, '/')
    if (!['GET', 'HEAD'].includes(req.method)) return next()
    try {
      const media = path.startsWith('/media/')
      if (!media && path.includes('.')) return next()
      const { content } = loadContent()
      const files = await publicMedia(content.projects)
      const docs = publicDocuments(content.projects)
      if (media) {
        const key = path.slice(1)
        const item = files.get(key) ?? docs.get(key)
        const file = path === '/' + portraitPath ? content.site.portrait?.src : item?.source
        if (!file) return notFound(res)
        const bytes = await readFile(file)
        res.writeHead(200, { 'Content-Type': item?.mime ?? 'image/webp', 'Cache-Control': 'no-cache' })
        return res.end(bytes)
      }
      const routes = routesFor(content, server.config.base, process.env.SITE_ORIGIN, files, docs)
      const page = routes.get(path.endsWith('/') ? path : path + '/')
      if (!page) return notFound(res)
      const template = await server.transformIndexHtml('/index.html', await readFile('index.html', 'utf8'))
      const { render } = await server.ssrLoadModule('/src/entry-server.jsx')
      const html = await render(template, page)
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
    } catch (error) {
      console.error(error.message)
      res.writeHead(500)
      res.end('Unable to render this page.')
    }
  }
}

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
  configResolved(config) {
    if (config.command === 'build') checkContent()
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      let path
      try {
        path = decodeURIComponent(req.url.split('?')[0]).replaceAll('\\', '/')
      } catch {
        return notFound(res)
      }
      if (/(^|\/)sources(\/|$)/i.test(path)) return notFound(res)
      next()
    })
    validatePreview()
    server.watcher.add(source)
    return () => server.middlewares.use(developmentPages(server))
  },
  configurePreviewServer(server) {
    return () => server.middlewares.use((req, _res, next) => {
      req.url = req.url.replace(/^\/[a-z0-9-]+(?=\?|$)/, '$&/index.html')
      next()
    })
  },
  handleHotUpdate({ file, server }) {
    if (resolve(file) !== source) return
    if (validatePreview()) server.ws.send({ type: 'full-reload' })
    return []
  },
}

export default defineConfig({
  appType: 'mpa',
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
        '**/.build/**', '**/references/**', '**/sources/**',
      ],
    },
  },
})
