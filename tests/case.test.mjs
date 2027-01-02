import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createServer } from 'vite'
import { loadContent, prepareContent, source } from '../scripts/content.mjs'
import { parseBlocks } from '../scripts/parse-content.mjs'
import { publicDocuments, publicMedia, routesFor } from '../scripts/routes.mjs'

const fence = '```'
const encode = items => items.map(item => fence + 'json\n' + JSON.stringify(item) + '\n' + fence).join('\n')

async function createRenderer(t) {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const { render } = await server.ssrLoadModule('/src/entry-server.jsx')
  const template = await readFile('index.html', 'utf8')
  return page => render(template, page)
}

test('all four case routes render authentic artifacts, approved live resources and simplified UI', async t => {
  const render = await createRenderer(t)
  const { content } = loadContent()
  const media = await publicMedia(content.projects)
  const docs = publicDocuments(content.projects)

  for (const base of ['/', '/portfolio/']) {
    const routes = routesFor(content, base, '', media, docs)
    for (const project of content.projects) {
      const page = routes.get('/' + project.slug + '/')
      const html = await render(page)
      const main = html.match(/<main[\s\S]+?<\/main>/)[0]

      assert.equal(main.match(/<h1\b/g)?.length, 1, project.slug)
      assert.ok(main.includes('href="' + base + '#work"'), project.slug)
      assert.ok(main.includes(content.site.actions.backToWork), project.slug)
      assert.ok(main.includes('data-case="' + project.slug + '"'), project.slug)
      assert.match(main, /fetchpriority="high"/i, project.slug)

      // Summary appears once (in the Hero) while Background preserves context, audience and scope.
      assert.equal(main.split(project.summary).length - 1, 1, project.slug + ' summary count')
      assert.ok(main.includes(project.context), project.slug + ' context')
      assert.ok(main.includes(project.audience), project.slug + ' audience')
      assert.ok(main.includes(project.scope), project.slug + ' scope')

      // Adaptive metadata facts count (6 for SILANTRO/DocuTrack/ParcelIn, 5 for FIRELINE).
      const expectedFacts = [
        project.client, project.type, project.role, project.period, project.status, project.domain, project.tools,
      ].filter(Boolean).length
      assert.ok(main.includes('data-count="' + expectedFacts + '"'), project.slug + ' facts count')
      if (project.client) assert.ok(main.includes(project.client), project.slug + ' client')
      if (project.tools) assert.ok(main.includes(project.tools.join(', ')), project.slug + ' tools')

      // Sticky chapter navigation matches public sections exactly.
      const nav = main.match(/<nav class="case-chapter-nav[\s\S]+?<\/nav>/)[0]
      const navIds = [...nav.matchAll(/href="#([^"]+)"/g)].map(m => m[1])
      assert.deepEqual(navIds, project.navigation.map(item => item.id), project.slug + ' nav ids')

      // Related projects (2 distinct wrapped cases).
      const related = main.match(/<section class="case-related"[\s\S]+?<\/section>/)[0]
      assert.equal(related.match(/class="case-related-card"/g)?.length, 2, project.slug + ' related cards')
      assert.ok(related.includes(content.site.caseStudy.relatedHeading))
      assert.ok(related.includes(content.site.caseStudy.allWork))

      // Private assets, lanyard code, redundant micro-prompts, technical disclaimers and Open in Figma links stay absent.
      assert.doesNotMatch(main, /Open in Figma|pass-strap|media\/angga\.webp|sources\/|Select a role|Select a finding|Switch category|Click to zoom|06 Verified|05 Verified|Projected Scope|third-party frame access/i, project.slug)
    }

    // SILANTRO: live website CTA + 4 original UML diagrams + 3 real screenshots
    const silantro = await render(routes.get('/silantro/'))
    assert.match(silantro, /Balai PPMHKP Surabaya II/)
    assert.match(silantro, /href="https:\/\/sipelab\.vercel\.app\/"[^>]*target="_blank"/)
    assert.match(silantro, /Visit Live Website/)
    assert.match(silantro, /silantro-uml-01-auth\.webp/)
    assert.match(silantro, /silantro-uml-04-admin\.webp/)
    assert.match(silantro, /silantro-screen-submission\.webp/)
    assert.match(silantro, /silantro-screen-verify\.webp/)
    assert.match(silantro, /cv-artifact-trigger--light/)
    assert.match(silantro, /<noscript>/)
    assert.doesNotMatch(silantro, /<iframe|cv-annotated/)

    // DocuTrack: live Figma prototype + View Prototype anchor + sanitized public SKPL PDF + 3 UML + 3 UI screens + editorial accordion
    const docutrack = await render(routes.get('/docutrack/'))
    assert.match(docutrack, /href="#prototype"[^>]*>View Prototype/)
    assert.match(docutrack, new RegExp('href="' + base + 'media/docutrack/case/docutrack-skpl-public\\.pdf"'))
    assert.match(docutrack, /View Requirements Document/)
    assert.match(docutrack, /class="cv-accordion"/)
    assert.match(docutrack, /Functional Requirements/)
    assert.match(docutrack, /Non-Functional Requirements/)
    assert.match(docutrack, /Feasibility Analysis/)
    assert.match(docutrack, /class="cv-acc-trigger"[^>]*aria-expanded="true"/)
    assert.match(docutrack, /docutrack-uml-usecase\.webp/)
    assert.match(docutrack, /docutrack-uml-activity-review\.webp/)
    assert.match(docutrack, /docutrack-uml-sequence-review\.webp/)
    assert.match(docutrack, /docutrack-screen-dashboard\.webp/)
    assert.match(docutrack, /<iframe[^>]+src="https:\/\/embed\.figma\.com\/proto\/[^>]+allow="fullscreen"/)
    assert.match(docutrack, /class="case-prototype-toggle mono"[^>]*aria-pressed="false"/)
    assert.doesNotMatch(docutrack, /www\.figma\.com|[?&]t=|viewport=|case-prototype-fallback/)

    // FIRELINE: research-first, no prototype, real concept screen, understated synthesis matrix
    const fireline = await render(routes.get('/fireline/'))
    assert.match(fireline, /802\.17 Hectares/)
    assert.match(fireline, /11 Members Across 4 Disciplines/)
    assert.match(fireline, /class="cv-synthesis-matrix"/)
    assert.match(fireline, /fireline-screen-incident\.webp/)
    assert.match(fireline, /Reconstructed from verified interview evidence/)
    assert.doesNotMatch(fireline, /Learnings|<iframe|figma|case-hero-actions/i)

    // ParcelIn: live Figma prototype + View Prototype anchor + seller journey + 3 UI screens + native Design System Showcase + clean findings
    const parcelin = await render(routes.get('/parcelin/'))
    assert.match(parcelin, /href="#prototype"[^>]*>View Prototype/)
    assert.match(parcelin, /parcelin-seller-journey\.webp/)
    assert.match(parcelin, /parcelin-screen-dashboard\.webp/)
    assert.match(parcelin, /parcelin-screen-orders\.webp/)
    assert.match(parcelin, /class="pds"/)
    assert.match(parcelin, /role="tablist"[^>]*aria-label="Design System Showcase"/)
    assert.match(parcelin, /#EAB450/)
    assert.match(parcelin, /#176B4D/)
    assert.match(parcelin, /#FFFEFD/)
    assert.match(parcelin, /parcelin-product-ready\.webp/)
    assert.match(parcelin, /parcelin-product-preorder\.webp/)
    assert.match(parcelin, /<iframe[^>]+src="https:\/\/embed\.figma\.com\/proto\//)
    assert.match(parcelin, /class="cv-evidence-findings"/)
    assert.match(parcelin, /FAQ Settings Placement/)
    assert.match(parcelin, /Add Product Discoverability/)
    assert.match(parcelin, /Shipping Option Clarity/)
    assert.doesNotMatch(parcelin, /parcelin-design-system\.webp|Select a component|Click to interact|Explore the design system|06 Moderated Sessions|Proposed improvements for the next iteration|Select a finding|www\.figma\.com/i)
  }
})

test('unverified fixture hides prototypes and website actions while preserving core blocks', async t => {
  const render = await createRenderer(t)
  const raw = await readFile(source, 'utf8')
  const records = parseBlocks(raw).map(block => block.record)
  const copy = structuredClone(records)
  const [site, ...projects] = copy

  site.resourceStatus.verifiedHrefs = []
  projects[0].sections[0].blocks.push(
    { type: 'metrics', title: 'Scope overview', items: ['4 laboratories', '22 use cases'] },
  )

  const { content } = prepareContent(encode(copy), {
    exists: p => p.endsWith('cover.webp') || p.endsWith('angga.webp'),
  })
  const media = await publicMedia(content.projects)
  const routes = routesFor(content, '/', '', media, new Map())

  for (const slug of ['docutrack', 'parcelin']) {
    const html = await render(routes.get('/' + slug + '/'))
    const main = html.match(/<main[\s\S]+?<\/main>/)[0]
    assert.doesNotMatch(main, /<iframe|embed\.figma\.com|href="#prototype"/, slug)
  }

  const silantro = await render(routes.get('/silantro/'))
  const silantroMain = silantro.match(/<main[\s\S]+?<\/main>/)[0]
  assert.match(silantroMain, /case-points--metrics/)
  assert.doesNotMatch(silantroMain, /sipelab\.vercel\.app|Visit Live Website/)
})
