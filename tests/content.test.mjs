import { createHash } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { source, prepareContent } from '../scripts/content.mjs'
import { parseBlocks } from '../scripts/parse-content.mjs'
import { filterProjects } from '../src/lib/projects.js'

const original = readFileSync(source, 'utf8')
const records = parseBlocks(original).map(block => block.record)
const fence = '```'
const encode = items => items.map(item => fence + 'json\n' + JSON.stringify(item) + '\n' + fence).join('\n')
const preview = markdown => prepareContent(markdown, { exists: () => false })

function checkpointBlock(project) {
  return project.sections.flatMap(section => section.blocks).find(block => block.type === 'checkpoints')
}

function fixture(change) {
  const copy = structuredClone(records)
  change(copy)
  return encode(copy)
}

test('current editorial snapshot and gallery filters', () => {
  const { site, projects } = preview(original).content
  assert.equal(records.length, 5)
  assert.deepEqual(Object.keys(site.filters).map(key => filterProjects(projects, key).length), [4, 2, 3])
  assert.deepEqual(projects.map(p => p.slug), ['silantro', 'docutrack', 'fireline', 'parcelin'])
  assert.equal(original.match(/"href"\s*:/g).length, 14)
})

test('UTF-8 BOM, LF, CRLF, notes and nested samples', () => {
  const sample = '\uFEFFEditorial note\n~~~~\n' + encode(records) + '\n~~~~\n' + original.replaceAll('\r\n', '\n')
  assert.deepEqual(preview(sample), preview(original))
  assert.deepEqual(preview(sample.replaceAll('\n', '\r\n')), preview(original))
})

test('malformed and unfinished blocks identify position without quoting input', () => {
  assert.throws(() => parseBlocks('notes\n```json\n{\n"private": ]\n```'),
    { message: 'CONTENT.md block 1, line 4: malformed JSON' })
  assert.throws(() => parseBlocks(encode(records) + '\n```json\n{}'), /block 6, line 16: unclosed/)
})

for (const [name, change, pattern] of [
  ['missing site', r => r.shift(), /exactly one site/],
  ['second site', r => r.push(r[0]), /exactly one site/],
  ['unknown record', r => r.push(null), /project record/],
  ['duplicate slug', r => r[1].slug = r[2].slug, /duplicate slug/],
  ['duplicate order', r => r[2].order = r[3].order, /duplicate order/],
  ['invalid slug', r => r[1].slug = 'a--B', /invalid slug/],
  ['invalid order', r => r[1].order = '1', /order/],
  ['missing role', r => delete r[1].role, /block 2, opening line 4.role/],
  ['category', r => r[1].categories = ['other'], /categories/],
  ['empty process', r => r[1].sections[0].blocks.push({ type: 'process', title: 'T', label: 'L', steps: [] }), /steps/],
  ['step label', r => checkpointBlock(r[2]).steps[0].label = '', /label/],
  ['navigation', r => delete r[0].navigation.menu, /navigation.menu/],
  ['case facts client', r => delete r[0].caseFacts.client, /caseFacts.client/],
  ['case study labels', r => delete r[0].caseStudy.fullscreen, /caseStudy.fullscreen/],
  ['empty introduction', r => r[0].hero = [], /hero/],
  ['blank phrase', r => r[0].hero[1] = ' ', /hero/],
  ['accessible placeholder', r => r[0].accessibility.projectLink = 'Open', /projectLink/],
  ['unsafe HTML', r => r[1].summary = '<script>', /summary/],
  ['bad optional field', r => r[1].pageTitle = 123, /pageTitle/],
  ['invalid URL', r => r[0].training[0].href = 'javascript:alert(1)', /HTTPS/],
  ['URL credentials', r => r[1].links[0].href = 'https://a:b@example.com', /HTTPS/],
  ['stale verification', r => r[0].resourceStatus.verifiedHrefs = ['https://example.org'], /stale/],
  ['traversal', r => r[1].cover = 'assets/../x.webp', /asset path/],
  ['encoded path', r => r[1].cover = 'assets/%2e%2e/x.webp', /asset path/],
  ['absolute path', r => r[0].cv = 'C:/private.pdf', /asset path/],
  ['file type', r => r[0].portrait.src = 'assets/profile/script.js', /asset path/],
  ['unapproved project pdf', r => r[2].document = { label: 'SKPL', src: 'assets/docutrack/case/SKPL.pdf' }, /sanitized public PDF/],
  ['private source pdf', r => r[2].document = { label: 'SKPL', src: 'sources/docutrack/SKPL.pdf' }, /asset path/],
]) {
  test('rejects ' + name, () => assert.throws(() => preview(fixture(change)), pattern))
}

test('nested public allowlist and exact verification', () => {
  const input = fixture(([site, project, docutrack]) => {
    site.internal = site.navigation.notes = checkpointBlock(docutrack).steps[0].secret = 'PRIVATE'
    site.resourceStatus.verifiedHrefs = [project.links[0].href]
    project.links[0].notes = 'PRIVATE'
  })
  const { content } = preview(input)
  const json = JSON.stringify(content)
  assert.doesNotMatch(json, /resourceStatus|verifiedHrefs|PRIVATE/)
  assert.equal(json.match(/https:/g).length, 1)
  assert.deepEqual(content.projects[0].links, [records[1].links[0]])
  assert.equal(content.site.training[0].title, records[0].training[0].title)
  const unverified = preview(fixture(([site]) => { site.resourceStatus.verifiedHrefs = [] })).content
  assert.doesNotMatch(JSON.stringify(unverified), /https:/)
  const live = JSON.stringify(preview(original).content)
  assert.match(live, /https:\/\/sipelab\.vercel\.app\//)
  assert.equal((live.match(/https:\/\/embed\.figma\.com\/proto\//g) ?? []).length, 2)
  assert.doesNotMatch(live, /linkedin\.com|github\.com|drive\.google\.com|figma\.com\/deck|www\.figma\.com/)
})

test('project addition, sorting, optional fields and removal', () => {
  const input = fixture(r => {
    const extra = { ...r[1], slug: 'new-case', order: 0 }
    delete extra.links
    delete extra.media
    r.push(extra)
  })
  const { projects } = preview(input).content
  assert.equal(projects.length, 5)
  assert.equal(projects[0].slug, 'new-case')
  const noVerified = records.map((r, i) => i === 0 ? { ...r, resourceStatus: { verifiedHrefs: [] } } : r)
  assert.equal(preview(encode(noVerified.slice(0, 2))).content.projects.length, 1)
  assert.equal(preview(encode(noVerified.slice(0, 1))).content.projects.length, 0)
})

test('preview omits missing files, release requires assets, alternatives and contacts', () => {
  const { missing, content } = preview(original)
  assert.ok(missing.includes(records[0].cv))
  assert.ok(missing.includes(records[1].cover))
  assert.equal(content.site.cv, undefined)
  assert.equal(content.projects[0].cover, undefined)
  assert.equal(content.projects[1].document, undefined)
  const release = { release: true, exists: () => true }
  const withoutAlt = fixture(([, project]) => { delete project.coverAlt })
  assert.throws(() => prepareContent(withoutAlt, release), /missing coverAlt[\s\S]*unverified contact/)
  assert.throws(() => prepareContent(original, release), /unverified contact/)
  const reviewed = fixture(([site, ...projects]) => {
    site.resourceStatus.verifiedHrefs = site.social.map(item => item.href)
    for (const p of projects) p.coverAlt = 'Test image'
    projects[0].media = [{ src: 'assets/optional.png', alt: 'Test figure' }]
  })
  assert.throws(() => prepareContent(reviewed, { ...release, exists: () => false }), /Release blocked/)
  const result = prepareContent(reviewed, { ...release, exists: path => !path.endsWith('.png') })
  assert.deepEqual(result.content.projects[0].media, [])
  assert.equal(result.content.site.social.length, 2)
})

test('public profile and positioning', () => {
  const { site, projects } = preview(original).content
  assert.deepEqual(site.leadership.map(item => item.role), [
    'Vice President', 'Head of the Talent and Interest Department',
    'Deputy Head of the Talent and Interest Department',
  ])
  assert.deepEqual(site.awards.map(item => item.recognition), ['2nd Place', 'Selected Participant', '3rd Place'])
  assert.deepEqual(site.training.map(item => item.title), [
    'User Experience Academy', 'UI/UX Career Starter Bootcamp', 'UI/UX Design Bootcamp',
  ])
  assert.equal(site.availability, 'Open to opportunities and collaborations')
  assert.doesNotMatch(JSON.stringify({ site, projects }), /internship|Tatacipta|KIP Kuliah|Earlier leadership|UKKI Goes to TPQ|Musyawarah Besar/i)
})

test('case navigation follows visible sections in numeric order', () => {
  const data = fixture(([, project]) => {
    const first = project.sections[0]
    project.sections = [
      { ...first, id: 'last', order: 9, navLabel: 'Short label' },
      { ...first, visibility: 'pending', id: 'draft', order: 3, title: 'SECRET' },
      { ...first, visibility: 'private', id: 'hidden', order: 4, title: 'SECRET' },
      first,
    ]
  })
  const { projects } = preview(data).content
  assert.deepEqual(projects[0].navigation, [
    { id: 'background', label: 'Background' }, { id: 'last', label: 'Short label' },
  ])
  assert.doesNotMatch(JSON.stringify(projects), /SECRET|Learnings|"visibility":/)
  assert.equal(preview(fixture(([, p]) => p.sections.pop())).content.projects[0].sections.length,
    records[1].sections.length - 1)
})

for (const [reason, change, pattern] of [
  ['duplicate id', s => s[1].id = s[0].id, /section id/],
  ['unsafe id', s => s[0].id = 'a#b', /section id/],
  ['duplicate order', s => s[1].order = s[0].order, /section order/],
  ['invalid order', s => s[0].order = 0, /section order/],
  ['missing label', s => delete s[0].navLabel, /navLabel/],
  ['unknown visibility', s => s[0].visibility = true, /visibility/],
  ['empty public section', s => s[0].blocks = [], /empty public/],
  ['unsupported type', s => s[0].blocks = [{ type: 'html' }], /unsupported block/],
  ['invalid diagram', s => s[0].blocks = [{ type: 'diagram', src: '../x.png', alt: 'Test' }], /asset path/],
]) {
  test('section validation rejects ' + reason, () => {
    assert.throws(() => preview(fixture(([, p]) => change(p.sections))), pattern)
  })
}

test('optional media and resources cannot leave empty navigation entries', () => {
  const data = fixture(([site, p]) => {
    site.resourceStatus.verifiedHrefs = []
    p.sections[0].blocks = [
      { type: 'image', src: 'assets/photo.png', alt: 'Test' },
      { type: 'resources', links: p.links },
    ]
  })
  assert.equal(preview(data).content.projects[0].navigation[0].id, 'problem-objectives')
  const { content } = prepareContent(data, { exists: () => true })
  assert.equal(content.projects[0].sections[0].blocks.length, 1)
})

test('case architecture retains the original 14 destinations and reviewed case values', () => {
  function values(item) {
    return typeof item === 'object' ? Object.values(item).flatMap(values) : [item]
  }
  const digest = items => createHash('sha256').update(JSON.stringify(items.sort())).digest('hex')
  const [{ resourceStatus, ...siteNoStatus }, ...projects] = records
  const urls = values([siteNoStatus, ...projects]).filter(item => String(item).startsWith('https://'))
  assert.equal(urls.length, 14)
  assert.equal(digest(urls), '3328c51dfaf10797ef3ebb797264733df21be2463b76b89be4f53376edc06d54')
  assert.equal(resourceStatus.verifiedHrefs.length, 3)
  assert.ok(resourceStatus.verifiedHrefs.includes('https://sipelab.vercel.app/'))
  const fingerprints = projects.map(({ sections, tools, coverAlt, ...facts }) => {
    assert.equal(typeof coverAlt, 'string')
    assert.ok(coverAlt.trim().length > 20)
    const blocks = sections.flatMap(section => section.blocks.map(({ type, ...body }) => body))
    return digest(values([facts, blocks]))
  })
  assert.deepEqual(fingerprints, [
    'c2cb61313c01a9c6c769c344f4ea97b9f6800467833eab93ad218a30f8a72bb9',
    '5bacc348215b68fab428a688de6b6744fe42ee18ff41ff1e38c143c0e3a4d310',
    'e51eeeda51584df38921b6c98696e612417254b19084be2a574e2260c6dad1c8',
    'd15e7f449e6e0fe0ea89771db71356fc772f886115e17f963d8a44093eabb984',
  ])
})

test('case claims distinguish personal work, team research and seller observations', () => {
  const { site, projects } = preview(original).content
  const [lab, docs, fire, seller] = projects.map(item => JSON.stringify(item))
  assert.equal(projects[0].sections.length, 8)
  assert.match(lab, /Balai PPMHKP Surabaya II/)
  assert.match(lab, /Laboratory Service Digitalization/)
  assert.match(lab, /No Request Tracking/)
  assert.match(lab, /Repetitive Data Entry/)
  assert.match(lab, /Paper Dependency/)
  assert.match(lab, /Fragmented Workflows/)
  assert.match(lab, /all 4 UML Use Case Diagrams and 22 Use Case Specifications/i)
  assert.match(lab, /Functional Demo/)
  assert.doesNotMatch(lab, /five roles|5 stakeholder/)
  assert.match(docs, /6 functional requirements, 5 non-functional/)
  assert.match(docs, /all UML diagrams/i)
  assert.match(docs, /Pending/)
  assert.match(fire, /KARHUTLA/)
  assert.match(fire, /West Kalimantan/)
  assert.match(fire, /802\.17 Hectares/)
  assert.match(fire, /11 Members Across 4 Disciplines/)
  assert.match(fire, /volunteer firefighter from a private fire brigade in Pontianak/)
  assert.match(fire, /Reconstructed from verified interview evidence/)
  assert.doesNotMatch(fire, /prototype|learnings|\bfigma\b/i)
  assert.match(seller, /three sellers and three buyers/)
  assert.match(seller, /FAQ Settings Placement/)
  assert.match(seller, /Add Product Discoverability/)
  assert.match(seller, /Shipping Option Clarity/)
  assert.match(seller, /shared design system created collaboratively by the team/)
  assert.doesNotMatch(seller, /\bSUS\b|Maze|six user interviews|\.xlsx|Select a finding|06 Moderated Sessions|Proposed improvements for the next iteration/i)
  const homeCopy = JSON.stringify([site.hero, site.workIntro, site.aboutHeading, site.about, site.description])
  for (const json of [homeCopy, lab, docs, fire, seller]) {
    assert.doesNotMatch(json, /\b(I|My|Me|Myself|We|Our|Us|my|me|myself|we|our|us)\b/)
    assert.doesNotMatch(json, /\u2014/)
  }
  // Public case study copy punctuation rules: no colons or semicolons in authored text.
  function scanStrings(node) {
    if (typeof node === 'string') return [node]
    if (Array.isArray(node)) return node.flatMap(scanStrings)
    if (node && typeof node === 'object') {
      return Object.entries(node)
        .filter(([k]) => !['type', 'src', 'href', 'embedUrl', 'icon', 'id', 'slug'].includes(k))
        .flatMap(([, v]) => scanStrings(v))
    }
    return []
  }
  for (const project of projects) {
    for (const value of scanStrings(project)) {
      assert.doesNotMatch(value, /[:;]/, project.slug + ': ' + value)
    }
  }
})

test('prototype chapters require exact approval and emit only sanitized embed settings', () => {
  const draft = preview(fixture(([site]) => {
    site.resourceStatus.verifiedHrefs = []
  })).content
  const approved = preview(fixture(([site, ...projects]) => {
    for (const project of projects) {
      const block = project.sections.find(section => section.id === 'prototype')?.blocks[0]
      if (!block) continue
      block.secret = 'PRIVATE'
      if (!site.resourceStatus.verifiedHrefs.includes(block.href)) {
        site.resourceStatus.verifiedHrefs.push(block.href)
      }
      project.links.push({ label: 'duplicate', href: block.href })
    }
  })).content
  for (const index of [1, 3]) {
    assert.ok(!draft.projects[index].navigation.some(item => item.id === 'prototype'))
    const p = approved.projects[index]
    assert.ok(p.navigation.some(item => item.id === 'prototype'))
    const block = p.sections.find(item => item.id === 'prototype').blocks[0]
    const url = new URL(block.embedUrl)
    assert.equal(url.origin, 'https://embed.figma.com')
    assert.ok(url.searchParams.get('embed-host') && url.searchParams.get('starting-point-node-id'))
    assert.ok(block.allowFullscreen && block.title)
    assert.doesNotMatch(JSON.stringify(p), /PRIVATE|duplicate|www\.figma|[?&]t=|viewport=/)
  }
})

test('rejects non-prototype URLs and malformed Figma node parameters', () => {
  for (const href of ['https://www.figma.com.example.org/proto/abc', 'https://www.figma.com/board/abc',
    'https://www.figma.com/proto/abc?node-id=bad', 'https://www.figma.com/proto/abc?node-id=1-2&node-id=2-3']) {
    assert.throws(() => preview(fixture(([, , project]) => {
      project.sections.find(item => item.id === 'prototype').blocks[0].href = href
    })), /Figma/)
  }
})

test('research synthesis requires attribution and strips unlisted evidence fields', () => {
  const change = fn => fixture(([, , , p]) => fn(p.sections.find(s => s.id === 'research-synthesis').blocks.find(b => b.type === 'evidence-map')))
  assert.throws(() => preview(change(b => delete b.attribution)), /attribution/)
  assert.throws(() => preview(change(b => delete b.items[0].finding)), /finding/)
  const result = preview(change(b => b.items[0].respondent = 'PRIVATE'))
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/)
})
