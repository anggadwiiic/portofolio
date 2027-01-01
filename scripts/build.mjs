import { appendFile, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { loadContent } from './content.mjs'
import { portraitPath, routesFor } from './routes.mjs'

const { values } = parseArgs({ options: { base: { type: 'string', default: '/' } } })
const base = values.base.endsWith('/') ? values.base : values.base + '/'
const { content } = loadContent()
const routes = routesFor(content, base, process.env.SITE_ORIGIN)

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
await appendFile('dist/licenses.txt', '\n' + await readFile('licenses/react-bits.txt', 'utf8'))
if (content.site.portrait) {
  const destination = join('dist', portraitPath)
  await mkdir(dirname(destination), { recursive: true })
  await copyFile(content.site.portrait.src, destination)
}
const template = await readFile('dist/index.html', 'utf8')
for (const [path, page] of routes) {
  const directory = join('dist', path)
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, 'index.html'), await render(template, page))
}
console.log('Static pages:', routes.size)
