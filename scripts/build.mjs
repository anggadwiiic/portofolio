import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { loadContent } from './content.mjs'
import { portraitPath, publicDocuments, publicMedia, routesFor } from './routes.mjs'

const { values } = parseArgs({ options: { base: { type: 'string', default: '/' } } })
const base = values.base.endsWith('/') ? values.base : values.base + '/'
const { content } = loadContent()
const files = await publicMedia(content.projects)
const docs = publicDocuments(content.projects)
const routes = routesFor(content, base, process.env.SITE_ORIGIN, files, docs)

// Keep the server entry outside the directory published by the static host.
await build({
  configFile: false,
  build: {
    ssr: 'src/entry-server.jsx',
    outDir: '.build/server',
    rolldownOptions: { output: { entryFileNames: 'render.mjs' } },
  },
})
const { render } = await import(pathToFileURL(resolve('.build/server/render.mjs')))
await build({ base, build: { emptyOutDir: true } })
if (content.site.portrait) {
  const destination = join('dist', portraitPath)
  await mkdir(dirname(destination), { recursive: true })
  await copyFile(content.site.portrait.src, destination)
}
for (const [path, { source }] of [...files, ...docs]) {
  const destination = join('dist', path)
  await mkdir(dirname(destination), { recursive: true })
  await copyFile(source, destination)
}
const template = await readFile('dist/index.html', 'utf8')
for (const [path, page] of routes) {
  const directory = join('dist', path)
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, 'index.html'), await render(template, page))
}
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue
  const file = join(entry.parentPath, entry.name)
  const rel = relative('dist', file).replaceAll('\\', '/')
  const isApprovedDoc = docs.has(rel)
  if (entry.isSymbolicLink() || /(?:^|\/)sources\//i.test(rel) ||
      (!isApprovedDoc && /\.(pdf|xlsx?|docx?|pptx?|md|csv|map)$/i.test(rel)) ||
      (/\.txt$/i.test(entry.name) && entry.name !== 'licenses.txt')) {
    throw new Error('Unexpected private file in static output')
  }
  if (/\.(html|js|css|json)$/i.test(entry.name) &&
      /\bsources[\\/]|verifiedHrefs|resourceStatus|CONTENT\.md/i.test(await readFile(file, 'utf8'))) {
    throw new Error('Private source reference in static output')
  }
}
console.log('Static pages:', routes.size)
