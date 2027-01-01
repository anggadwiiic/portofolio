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

function processBlock(project) {
  return project.sections.flatMap(section => section.blocks).find(block => block.type === 'process')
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
  ['empty process', r => processBlock(r[1]).steps = [], /steps/],
  ['step label', r => processBlock(r[1]).steps[0].label = '', /label/],
  ['navigation', r => delete r[0].navigation.menu, /navigation.menu/],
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
]) {
  test('rejects ' + name, () => assert.throws(() => preview(fixture(change)), pattern))
}

test('nested public allowlist and exact verification', () => {
  const input = fixture(([site, project]) => {
    site.internal = site.navigation.notes = processBlock(project).steps[0].secret = 'PRIVATE'
    site.resourceStatus.verifiedHrefs = [project.links[0].href]
    project.links[0].notes = 'PRIVATE'
  })
  const { content } = preview(input)
  const json = JSON.stringify(content)
  assert.doesNotMatch(json, /resourceStatus|verifiedHrefs|PRIVATE/)
  assert.equal(json.match(/https:/g).length, 1)
  assert.deepEqual(content.projects[0].links, [records[1].links[0]])
  assert.equal(content.site.training[0].title, records[0].training[0].title)
  assert.doesNotMatch(JSON.stringify(preview(original).content), /https:/)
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
  assert.equal(preview(encode(records.slice(0, 2))).content.projects.length, 1)
  assert.equal(preview(encode(records.slice(0, 1))).content.projects.length, 0)
})

test('preview omits missing files, release requires assets, alternatives and contacts', () => {
  const { missing, content } = preview(original)
  assert.equal(missing.length, 6)
  assert.equal(content.site.cv, undefined)
  assert.equal(content.projects[0].cover, undefined)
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
  assert.doesNotMatch(JSON.stringify(projects), /SECRET|Learnings|visibility/)
  assert.equal(preview(fixture(([, p]) => p.sections.pop())).content.projects[0].sections.length, 5)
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
  const data = fixture(([, p]) => {
    p.sections[0].blocks = [
      { type: 'image', src: 'assets/photo.png', alt: 'Test' },
      { type: 'resources', links: p.links },
    ]
  })
  assert.equal(preview(data).content.projects[0].navigation[0].id, 'problem-goals')
  const { content } = prepareContent(data, { exists: () => true })
  assert.equal(content.projects[0].sections[0].blocks.length, 1)
})

test('migration retains the 14 original URLs and original project values', () => {
  // Compare the pre-migration values without storing a second copy of the editorial source.
  function values(item) {
    return typeof item === 'object' ? Object.values(item).flatMap(values) : [item]
  }
  const digest = items => createHash('sha256').update(JSON.stringify(items.sort())).digest('hex')
  const urls = values(records).filter(item => String(item).startsWith('https://'))
  assert.equal(urls.length, 14)
  assert.equal(digest(urls), '3328c51dfaf10797ef3ebb797264733df21be2463b76b89be4f53376edc06d54')
  const fingerprints = records.slice(1).map(({ sections, tools, coverAlt, ...facts }) => {
    assert.equal(typeof coverAlt, 'string')
    assert.ok(coverAlt.trim().length > 20)
    const blocks = sections.flatMap(section => section.blocks.map(({ type, ...body }) => body))
    return digest(values([facts, blocks]))
  })
  assert.deepEqual(fingerprints, [
    'd4733f975377337e3046de5d00d7425f6c2a6e38a47eedbd286878c2d87807fa',
    '77bcf1289cffc5060f9ab2384929e3cb4ab99aa250811761de013931436bd120',
    'd1f12889f140e1a5fd041eb605130efd930347f94bda8f837faacf8cc126cbf0',
    '2d5bfa023fd87af0898f18c6a5e69924ba68c1d29edeb825d3a9b547239ca7fd',
  ])
})
