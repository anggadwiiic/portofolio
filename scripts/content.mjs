import { readFileSync, realpathSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseBlocks } from './parse-content.mjs'
import { validateContent } from './validate-content.mjs'

export const source = resolve('CONTENT.md')

function available(path) {
  const file = resolve(path)
  if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return false
  if (realpathSync.native(file) !== realpathSync.native('.') + file.slice(process.cwd().length)) {
    throw new Error('Asset redirected outside its declared path')
  }
  return true
}

export function prepareContent(markdown, { release = false, exists = available } = {}) {
  const content = validateContent(parseBlocks(markdown))
  const { site, projects } = content
  const missing = new Set()
  const blockers = []
  function present(path, required = true) {
    if (exists(path)) return true
    missing.add(path)
    if (required) blockers.push(path)
    return false
  }

  if (!present(site.cv)) delete site.cv
  if (!present(site.portrait.src)) delete site.portrait
  for (const project of projects) {
    if (!present(project.cover)) delete project.cover
    else if (!project.coverAlt) {
      blockers.push(project.slug + ': missing coverAlt')
      delete project.cover
    }
    if (project.document && !present(project.document.src, false)) delete project.document
    project.media = project.media.filter(item => present(item.src, false))
    project.sections = project.sections.filter(section => {
      section.blocks = section.blocks.flatMap(block => {
        if (block.src && !present(block.src, false)) return []
        if (block.type === 'artifacts') {
          const items = block.items.filter(item => present(item.src, false))
          return items.length ? [{ ...block, items }] : []
        }
        if (block.type === 'evidence-findings') {
          const items = block.items.map(item => {
            if (!item.media || present(item.media.src, false)) return item
            const { media: _omitted, ...rest } = item
            return rest
          })
          return [{ ...block, items }]
        }
        if (block.type === 'design-system') {
          const next = { ...block }
          if (next.gridScreen && !present(next.gridScreen.src, false)) delete next.gridScreen
          if (next.productMedia) {
            const readyOk = present(next.productMedia.ready.src, false)
            const preorderOk = present(next.productMedia.preorder.src, false)
            if (!readyOk || !preorderOk) delete next.productMedia
          }
          return [next]
        }
        return [block]
      })
      return section.blocks.length > 0
    })
    project.navigation = project.sections.map(({ id, navLabel }) => ({ id, label: navLabel }))
  }
  for (const label of ['LinkedIn', 'GitHub']) {
    if (!site.social.some(item => item.label === label)) blockers.push('unverified contact: ' + label)
  }
  if (release && blockers.length) throw new Error('Release blocked:\n' + blockers.join('\n'))
  return { content, missing: [...missing], blockers }
}

export function loadContent(options) {
  return prepareContent(readFileSync(source, 'utf8'), options)
}

export function checkContent(release = false) {
  const { content, blockers, missing } = loadContent({ release })
  const notices = new Set([...missing, ...blockers])
  console.log('Content valid. Projects:', content.projects.length)
  if (notices.size) console.warn('Content review:\n' + [...notices].join('\n'))
}
