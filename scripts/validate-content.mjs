function requireField(valid, path, reason) {
  if (!valid) throw new Error(path + ': ' + reason)
}

function text(value, path) {
  requireField(typeof value === 'string' && value.trim() && !/[<>\u0000]/.test(value),
    path, 'expected nonempty plain text')
  return value
}

function integer(value, path) {
  requireField(Number.isSafeInteger(value), path, 'expected an integer')
  return value
}

function url(value, path) {
  const parsed = URL.parse(text(value, path))
  requireField(/^https:\/\/[^/]/i.test(value) && !/[\s\\]/.test(value) &&
    parsed?.hostname && !parsed.username && !parsed.password, path, 'expected a public HTTPS URL')
  return value
}

function asset(extension) {
  return (value, path) => {
    const parts = text(value, path).split('/')
    requireField(parts.shift() === 'assets' && parts.length > 0 &&
      parts.every(part => /^[\w-]+(?:\.[\w-]+)*$/.test(part)) && extension.test(value),
    path, 'expected a safe relative asset path and supported file type')
    return value
  }
}

const image = asset(/\.(webp|avif|png|jpe?g)$/i)

function list(read, minimum = 1) {
  return (value, path) => {
    requireField(Array.isArray(value) && value.length >= minimum, path, 'expected an array with at least ' + minimum + ' items')
    return value.map((item, i) => read(item, path + '[' + i + ']'))
  }
}

function optional(read, fallback) {
  return (value, path) => value === undefined ? fallback : read(value, path)
}

function fields(keys, extra = {}) {
  const schema = { ...Object.fromEntries(keys.split(' ').map(key => [key, text])), ...extra }
  return (value, path) => {
    requireField(value && typeof value === 'object' && !Array.isArray(value), path, 'expected an object')
    const result = {}
    for (const [key, read] of Object.entries(schema)) {
      const item = read(value[key], path + '.' + key)
      if (item !== undefined) result[key] = item
    }
    return result
  }
}

const links = optional(list(fields('label', { href: url }), 0), [])
const siteFields = fields(
  'kind name shortName role location availability contactSubject title description hero workIntro aboutHeading about contactHeading contactText',
  {
    email(value, path) {
      requireField(/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(text(value, path)), path, 'invalid email')
      return value
    },
    navigation: fields('work about contact menu'),
    actions: fields('viewWork getToKnowMe downloadCV backToWork earlierLeadership'),
    filters: fields('all analysis uiux'),
    sections: fields('portfolio work about leadership education coursework gpa training awards contact'),
    chapters: fields('overview problem approach example outputs'),
    caseFacts: fields('role period status context audience scope'),
    accessibility: fields('skipToContent home primaryNavigation openMenu closeMenu filterGroup projectCountOne projectCountOther projectLink aboutNavigation chapterNavigation socialNavigation'),
    lanyard: fields('frontLabel backMonogram pauseLabel enableLabel'),
    portrait: fields('alt', { src: image }),
    cv: asset(/\.pdf$/i),
    social: links,
    skillGroups: list(fields('label', { items: list(text) })),
    leadership: list(fields('role organization period detail')),
    education: fields('institution program period gpa', { coursework: list(text) }),
    training: list(fields('title issuer', { href: optional(url) })),
    awards: list(fields('recognition title issuer', { year: integer })),
  },
)

const projectFields = fields(
  'kind slug name descriptor role period status context audience scope coverLabel card summary problemTitle problem outputTitle output',
  {
    order: integer,
    year: integer,
    categories: list(text),
    cover: image,
    coverAlt: optional(text),
    pageTitle: optional(text),
    pageDescription: optional(text),
    approach: list(text),
    example: fields('title label takeaway', { steps: list(fields('label text')) }),
    evidence: list(text),
    media: optional(list(fields('alt', { src: image, caption: optional(text) }), 0), []),
    links,
  },
)

export function validateContent(blocks) {
  const sites = blocks.filter(b => b.record?.kind === 'site')
  requireField(sites.length === 1, sites[1]?.location ?? 'CONTENT.md', 'expected exactly one site')
  const { record, location } = sites[0]
  const site = siteFields(record, location)
  for (const key of ['projectCountOne', 'projectCountOther', 'projectLink']) {
    const token = key === 'projectLink' ? '{project}' : '{count}'
    requireField(site.accessibility[key].includes(token), location + '.accessibility.' + key, 'missing ' + token)
  }

  const projects = []
  const slugs = new Set()
  const orders = new Set()
  for (const block of blocks) {
    if (block === sites[0]) continue
    const path = block.location
    requireField(block.record?.kind === 'project', path, 'expected project record')
    const project = projectFields(block.record, path)
    const { slug, order, categories, example } = project
    requireField(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), path, 'invalid slug')
    requireField(!slugs.has(slug), path, 'duplicate slug')
    requireField(!orders.has(order), path, 'duplicate order')
    requireField(categories.every(c => ['analysis', 'design', 'research'].includes(c)), path, 'invalid categories')
    requireField(example.steps.length === 3, path, 'expected three example.steps')
    slugs.add(slug)
    orders.add(order)
    projects.push(project)
  }

  const policy = location + '.resourceStatus.verifiedHrefs'
  const verified = new Set(list(url, 0)(record.resourceStatus?.verifiedHrefs, policy))
  const resources = [...site.social, ...site.training, ...projects.flatMap(p => p.links)]
  const known = new Set(resources.map(item => item.href).filter(Boolean))
  for (const href of verified) requireField(known.has(href), policy, 'stale verification entry')

  const approved = item => verified.has(item.href)
  site.social = site.social.filter(approved)
  for (const course of site.training) if (!approved(course)) delete course.href
  for (const project of projects) project.links = project.links.filter(approved)
  projects.sort((a, b) => a.order - b.order)
  return { site, projects }
}
