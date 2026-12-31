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
  ['step count', r => r[1].example.steps.pop(), /example.steps/],
  ['step label', r => r[1].example.steps[0].label = '', /label/],
  ['navigation', r => delete r[0].navigation.menu, /navigation.menu/],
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
    site.internal = site.navigation.notes = project.example.steps[0].secret = 'PRIVATE'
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
  assert.throws(() => prepareContent(original, release), /missing coverAlt[\s\S]*unverified contact/)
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
