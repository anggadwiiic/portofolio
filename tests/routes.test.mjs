import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import test from 'node:test'
import { createServer } from 'vite'
import { loadContent, source } from '../scripts/content.mjs'
import { publicCovers, publicDocuments, publicMedia, routesFor, sitePath } from '../scripts/routes.mjs'
import { filterProjects } from '../src/lib/projects.js'

const { content } = loadContent()
const covers = await publicCovers(content.projects)
const media = await publicMedia(content.projects)
const docs = publicDocuments(content.projects)

test('only the reviewed WebP covers are distributed with their original dimensions', async () => {
  assert.deepEqual([...covers], content.projects.map(({ slug, cover }, index) => [
    'media/' + slug + '/cover.webp', { source: cover, width: 1600, height: index < 2 ? 1000 : 800 },
  ]))
  const first = content.projects[0]
  await assert.rejects(publicCovers([{ ...first, cover: 'assets/silantro/screens/example.webp' }]), /Invalid public cover/)
  await assert.rejects(publicCovers([{ ...first, coverAlt: '' }]), /Invalid public cover/)
  assert.equal((await publicCovers([{ ...first, cover: undefined }])).size, 0)
})

for (const base of ['/', '/portfolio/']) {
  test('public gallery metadata, navigation and filters under ' + base, () => {
    const pages = routesFor(content, base, '', media, docs)
    const { links, filters, workIntro } = pages.get('/').data
    assert.equal(workIntro, content.site.workIntro)
    assert.deepEqual(filters, content.site.filters)
    assert.deepEqual(links.map(item => item.slug), ['silantro', 'docutrack', 'fireline', 'parcelin'])
    assert.deepEqual(filterProjects(links, 'analysis'), links.slice(0, 2))
    assert.deepEqual(filterProjects(links, 'uiux'), links.slice(1))
    assert.equal(filterProjects(links, 'uiux').at(-1).slug, 'parcelin')
    for (const [index, project] of content.projects.entries()) {
      const { name, slug, role, year, card, categories, coverLabel, coverAlt } = project
      const path = 'media/' + slug + '/cover.webp'
      const { width, height } = covers.get(path)
      assert.deepEqual(links[index], {
        name, slug, role, year, card, categories, coverLabel, href: base + slug + '/',
        image: { src: base + path, alt: coverAlt, width, height },
      })
      assert.equal(pages.get('/' + slug + '/').data.name, name)
    }
    assert.doesNotMatch(JSON.stringify(links), /assets\/|screens\/|references\/|resourceStatus|visibility|sections/)
  })
}

for (const base of ['/', '/portfolio/']) {
  test('private source documents are denied over HTTP under ' + base, async t => {
    const server = await createServer({
      base, logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
      optimizeDeps: { noDiscovery: true },
    })
    t.after(() => server.close())
    await server.listen()
    const root = server.resolvedUrls.local[0]
    const files = await readdir('sources', { recursive: true, withFileTypes: true })
      .catch(error => { if (error.code === 'ENOENT') return []; throw error })
    const paths = files.filter(file => file.isFile()).map(file =>
      resolve(file.parentPath, file.name).replaceAll('\\', '/'))
    const requests = ['sources/private.pdf', 'SOURCES/project/research.xlsx', '%73ources/board.txt?raw',
      'sources/project/diagram.png?url', ...paths.flatMap(path => [
        encodeURI(path.slice(process.cwd().length + 1)), '@fs/' + encodeURI(path),
      ])]
    for (const path of requests) {
      for (const method of ['HEAD', 'GET']) {
        const response = await fetch(root + path, { method, redirect: 'manual' })
        assert.equal(response.status, 404)
        if (method === 'GET') assert.equal(await response.text(), 'Page not found')
      }
    }
    t.diagnostic('Private files checked: ' + paths.length)
  })

  test('case payloads use public chapters, local media and two distinct related cases under ' + base, () => {
    const routes = routesFor(content, base, '', media, docs)
    assert.equal(routes.get('/').data.study, undefined)
    for (const p of content.projects) {
      const { study } = routes.get('/' + p.slug + '/').data
      assert.equal(study.back.href, base + '#work')
      assert.equal(study.cover.src, base + 'media/' + p.slug + '/cover.webp')
      assert.equal(study.facts.find(f => f.key === 'role').value, p.role)
      assert.deepEqual(study.navigation, study.sections.map(s => ({ id: s.id, label: s.navLabel })))
      assert.equal(new Set(study.related.map(item => item.slug)).size, 2)
      assert.ok(study.related.every(item => item.slug !== p.slug && item.href === base + item.slug + '/'))
      assert.doesNotMatch(JSON.stringify(study), /"visibility":|verifiedHrefs|\bsources\/|assets\/|screens\/|\.xlsx/)
      if (p.slug === 'docutrack') {
        assert.ok(study.actions.some(a => a.href === base + 'media/docutrack/case/docutrack-skpl-public.pdf'))
      } else {
        assert.doesNotMatch(JSON.stringify(study), /\.pdf/i)
      }
    }
  })
}

test('case media and public documents enforce strict per-project allowlists', async () => {
  for (const src of ['assets/silantro/screens/silantro-01-landing.webp', 'assets/docutrack/case/diagram.webp']) {
    const p = { ...content.projects[0], media: [{ src, alt: 'Diagram' }] }
    await assert.rejects(publicMedia([p]), /Unapproved case media/)
  }
  assert.equal(docs.size, 1)
  assert.ok(docs.has('media/docutrack/case/docutrack-skpl-public.pdf'))
  assert.throws(() => publicDocuments([{ slug: 'docutrack', document: { label: 'Raw', src: 'assets/docutrack/case/SKPL.pdf' } }]), /Unapproved public document/)
  assert.throws(() => publicDocuments([{ slug: 'silantro', document: { label: 'Wrong', src: 'assets/docutrack/case/docutrack-skpl-public.pdf' } }]), /Unapproved public document/)
})

test('development serves unchanged cover bytes at nested public URLs only', async t => {
  const server = await createServer({
    base: '/portfolio/', logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  await server.listen()
  const base = server.resolvedUrls.local[0]
  for (const [path, { source }] of covers) {
    const response = await fetch(base + path)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'image/webp')
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(source))
  }
  const pdfRes = await fetch(base + 'media/docutrack/case/docutrack-skpl-public.pdf')
  assert.equal(pdfRes.status, 200)
  assert.equal(pdfRes.headers.get('content-type'), 'application/pdf')
  await pdfRes.body.cancel()
  for (const path of ['media/unknown/cover.webp', 'assets/silantro/cover.webp', 'media/docutrack/case/SKPL.pdf',
    'references/gallery/qa-gallery-mobile-390.png', 'scripts/generate-covers.mjs', 'CONTENT.md']) {
    const response = await fetch(base + path)
    assert.ok([403, 404].includes(response.status), path)
    await response.body.cancel()
  }
})

test('route inventory follows project additions and removals', () => {
  const extra = {
    ...content.projects[0],
    slug: 'new-case',
    name: 'Additional case',
    sections: content.projects[0].sections.slice(0, 2),
  }
  const projects = [...content.projects, extra]
  const pages = routesFor({ ...content, projects }, '/', '', media, docs)
  assert.equal(pages.size, projects.length + 1)
  assert.equal(pages.get('/new-case/').data.name, extra.name)
  assert.equal(pages.get('/').data.links.at(-1).href, '/new-case/')
  projects.pop()
  const after = routesFor({ ...content, projects }, '/', '', media, docs)
  assert.ok(!after.has('/new-case/'))
  assert.ok(!after.get('/').data.links.some(link => link.href === '/new-case/'))
})

test('nested links, assets and optional canonical origin', () => {
  assert.equal(sitePath('/portfolio/', 'assets/photo.webp'), '/portfolio/assets/photo.webp')
  assert.throws(() => routesFor(content, '//example.org/', '', media, docs))
  assert.throws(() => routesFor(content, '/', 'https://example.org/path', media, docs))
  const pages = routesFor(content, '/portfolio/', 'https://example.org', media, docs)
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
  const template = await readFile('index.html', 'utf8')
  const urls = [...(await readFile(source, 'utf8')).matchAll(/"href"\s*:\s*"([^"]+)"/g)]
  for (const [path, page] of routesFor(content, '/', '', media, docs)) {
    const html = await render(template, page)
    assert.match(html, /<html lang="en">/)
    assert.match(html, /<header\b/)
    assert.ok(html.includes('aria-label="' + page.data.layout.accessibility.openMenu + '"'))
    assert.ok(html.includes('aria-expanded="false"'))
    assert.ok(html.includes('aria-controls="mobile-nav"'))
    assert.ok(html.includes('popover="auto"') && html.includes('id="mobile-nav"') && html.includes('class="mobile-nav-inner"'))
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
    const approvedExternal = path === '/silantro/' ? new Set(['https://sipelab.vercel.app/']) : new Set()
    assert.ok(urls.every(([, url]) => approvedExternal.has(url) || !html.includes(url)), path)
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
      assert.doesNotMatch(main, /<canvas|pass-reverse|Pause motion|Enable motion|backMonogram/)
      const gallery = main.match(/<section id="work"[\s\S]+?<\/section>/)[0]
      assert.equal(gallery.match(/class="project-card"/g)?.length, 4)
      assert.equal(gallery.match(/loading="lazy"/g)?.length, 4)
      assert.match(gallery, /class="filter-row"[^>]*hidden/)
      assert.match(gallery, /role="status"/)
      assert.deepEqual([...gallery.matchAll(/data-project="([^"]+)"/g)].map(m => m[1]),
        content.projects.map(project => project.slug))
      for (const { href, name, image, card, coverLabel, year } of page.data.links) {
        for (const value of [href, name, image.src, image.alt, card, coverLabel, year]) {
          assert.ok(gallery.includes(value))
        }
      }
      if (content.site.portrait) {
        assert.equal(main.match(/<img\b/g)?.length, 5)
        assert.equal(main.match(/<section class="hero"[\s\S]+?<\/section>/)[0].match(/<img\b/g)?.length, 1)
        assert.ok(main.includes('<svg') && main.includes('class="pass-strap"'))
        assert.ok(main.includes('pass-stack-one') && main.includes('pass-stack-two'))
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
  const page = routesFor(content, '/', 'https://example.org', media, docs).get('/')
  const missing = routesFor({ ...content, site: { ...content.site, portrait: undefined } }, '/', '', media, docs).get('/')
  const withoutPortrait = await render(template, missing)
  assert.doesNotMatch(withoutPortrait, /pass-photo|static-pass/)
  assert.equal(withoutPortrait.match(/<img\b/g)?.length, 4)
  page.data.name = '</script><script>test</script>'
  const html = await render(template, page)
  assert.match(html, /rel="canonical"/)
  assert.ok(!html.includes(page.data.name))
})
