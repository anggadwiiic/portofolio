import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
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
  if (content.site.portrait) {
    assert.equal(pages.get('/').data.hero.pass.src, '/portfolio/media/angga.webp')
  }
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
  const { PassFace } = await server.ssrLoadModule('/src/components/home/StaticPass.jsx')
  const monogram = content.site.lanyard.backMonogram
  const back = renderToStaticMarkup(createElement(PassFace, { pass: { monogram }, reverse: true }))
  assert.equal(back.replace(/<[^>]*>/g, ''), monogram)
  assert.doesNotMatch(back, /<img|<button|<a /)
  const template = await readFile('index.html', 'utf8')
  const urls = [...(await readFile(source, 'utf8')).matchAll(/"href"\s*:\s*"([^"]+)"/g)]
  for (const [path, page] of routesFor(content)) {
    const html = await render(template, page)
    assert.match(html, /<html lang="en">/)
    assert.match(html, /<header\b/)
    assert.ok(html.includes('aria-label="' + page.data.layout.accessibility.openMenu + '"'))
    assert.ok(html.includes('aria-expanded="false"'))
    assert.ok(html.includes('aria-controls="mobile-nav"'))
    assert.ok(html.includes('popover="auto"') && html.includes('id="mobile-nav"'))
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
    assert.equal(main.match(/<h1\b/g)?.length, 1)
    if (path === '/') {
      const intro = main.match(/<p class="hero-intro">([\s\S]+?)<\/p>/)[1]
      assert.equal(intro.replace(/<[^>]*>/g, ''), content.site.hero.join(' '))
      assert.equal(intro.match(/class="intro-phrase"/g)?.length, 4)
      assert.equal(main.match(/class="identity-line/g)?.length, 3)
      assert.ok(main.includes(content.site.heroRole))
      assert.doesNotMatch(main.match(/<section class="hero"[\s\S]+?<\/section>/)[0], /class="availability/)
      assert.match(main, /href="#work"/)
      assert.match(main, /href="#about"/)
      assert.ok(main.includes(content.site.actions.viewWork))
      assert.ok(main.includes(content.site.actions.getToKnowMe))
      assert.doesNotMatch(main, /<canvas|pass-reverse/)
      if (content.site.portrait) {
        assert.equal(main.match(/<img\b/g)?.length, 1)
        assert.ok(main.includes('src="/media/angga.webp"'))
        assert.ok(main.includes('alt="' + content.site.portrait.alt + '"'))
        assert.ok(main.includes(content.site.lanyard.frontLabel))
        assert.ok(main.includes('System Analyst'))
        assert.ok(main.includes('UX Designer'))
        assert.ok(main.includes('draggable="false"'))
      }
    } else {
      assert.ok(main.includes(page.data.summary))
      assert.ok(!main.includes('hero-intro'))
      assert.ok(!html.includes('/media/angga.webp'))
    }
    const payload = html.match(/id="page" type="application\/json">(.+?)<\/script>/)[1]
    assert.deepEqual(JSON.parse(payload), page.data)
  }
  const page = routesFor(content, '/', 'https://example.org').get('/')
  const missing = routesFor({ ...content, site: { ...content.site, portrait: undefined } }).get('/')
  assert.doesNotMatch(await render(template, missing), /pass-photo|<img|static-pass/)
  page.data.name = '</script><script>test</script>'
  const html = await render(template, page)
  assert.match(html, /rel="canonical"/)
  assert.ok(!html.includes(page.data.name))
})
