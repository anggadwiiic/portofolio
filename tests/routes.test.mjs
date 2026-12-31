import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createServer } from 'vite'
import { loadContent, source } from '../scripts/content.mjs'
import { routesFor, sitePath } from '../scripts/routes.mjs'

const { content } = loadContent()

test('route inventory follows project additions and removals', () => {
  const extra = { ...content.projects[0], slug: 'new-case', name: 'Additional case' }
  const projects = [...content.projects, extra]
  const pages = routesFor({ ...content, projects })
  assert.equal(pages.size, projects.length + 1)
  assert.equal(pages.get('/new-case/').data.name, extra.name)
  assert.equal(pages.get('/').data.links.at(-1).href, '/new-case/')
  projects.pop()
  const after = routesFor({ ...content, projects })
  assert.ok(!after.has('/new-case/'))
  assert.ok(!after.get('/').data.links.some(link => link.href === '/new-case/'))
})

test('nested links, assets and optional canonical origin', () => {
  assert.equal(sitePath('/portfolio/', 'assets/photo.webp'), '/portfolio/assets/photo.webp')
  assert.throws(() => routesFor(content, '//example.org/'))
  assert.throws(() => routesFor(content, '/', 'https://example.org/path'))
  const pages = routesFor(content, '/portfolio/', 'https://example.org')
  for (const [path, page] of pages) {
    assert.equal(page.canonical, 'https://example.org/portfolio' + path)
    assert.equal(page.data.layout.home, '/portfolio/')
    if (path !== '/') assert.equal(page.data.home, '/portfolio/')
  }
})

test('each route renders semantic HTML and a limited hydration payload', async t => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const { render } = await server.ssrLoadModule('/src/entry-server.jsx')
  const template = await readFile('index.html', 'utf8')
  const urls = [...(await readFile(source, 'utf8')).matchAll(/"href"\s*:\s*"([^"]+)"/g)]
  for (const [path, page] of routesFor(content)) {
    const html = await render(template, page)
    assert.match(html, /<html lang="en">/)
    assert.match(html, /<header\b/)
    assert.match(html, /<footer id="contact"/)
    assert.ok(html.includes('href="#main"') && html.includes('id="main"'))
    assert.ok(html.includes('href="' + page.data.layout.mail + '"'))
    for (const id of ['work', 'about']) {
      assert.ok(html.includes('href="/#' + id + '"'))
      if (path === '/') assert.ok(html.includes('id="' + id + '"'))
    }
    assert.match(html, /<title>.+<\/title>/)
    assert.match(html, /<meta property="og:description"/)
    assert.doesNotMatch(html, /canonical|resourceStatus|verifiedHrefs|CONTENT\.md|Editorial evidence/)
    assert.ok(urls.every(([, url]) => !html.includes(url)))
    const main = html.match(/<main[\s\S]+?<\/main>/)[0]
    assert.ok(main.includes(page.data.name))
    if (path !== '/') assert.ok(main.includes(page.data.summary))
    const payload = html.match(/id="page" type="application\/json">(.+?)<\/script>/)[1]
    assert.deepEqual(JSON.parse(payload), page.data)
  }
  const page = routesFor(content, '/', 'https://example.org').get('/')
  page.data.name = '</script><script>test</script>'
  const html = await render(template, page)
  assert.match(html, /rel="canonical"/)
  assert.ok(!html.includes(page.data.name))
})
