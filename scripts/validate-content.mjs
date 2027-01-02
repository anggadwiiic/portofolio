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
  const schema = { ...Object.fromEntries((keys ? keys.split(' ') : []).map(key => [key, text])), ...extra }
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
  'kind name shortName role navRole heroRole location availability contactSubject title description workIntro aboutHeading about contactHeading contactText',
  {
    hero: list(text),
    email(value, path) {
      requireField(/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(text(value, path)), path, 'invalid email')
      return value
    },
    navigation: fields('work about contact menu'),
    actions: fields('viewWork getToKnowMe downloadCV backToWork'),
    filters: fields('all analysis uiux'),
    sections: fields('portfolio work about leadership education coursework gpa training awards contact'),
    aboutNavigation: fields('about experience education achievements'),
    caseFacts: fields('client role period status type domain tools'),
    caseStudy: fields('eyebrow context audience scope takeaway finding implication resources fullscreen exitFullscreen prototypeNote prototypeLoading visitWebsite viewPrototype viewDocument relatedEyebrow relatedHeading allWork selectedRole compareAll before after showDetails hideDetails observation difficulty recommendation evidence userNeed designDecision reconstructed'),
    accessibility: fields('skipToContent home primaryNavigation openMenu closeMenu filterGroup projectCountOne projectCountOther projectLink aboutNavigation chapterNavigation socialNavigation'),
    lanyard: fields('frontLabel role'),
    portrait: fields('alt', { src: image }),
    cv: asset(/\.pdf$/i),
    social: links,
    skillGroups: list(fields('label', { items: list(text) })),
    leadership: list(fields('role organization period detail visibility')),
    education: fields('institution program period gpa', { coursework: list(text) }),
    training: list(fields('title issuer', { href: optional(url) })),
    awards: list(fields('recognition title issuer visibility', { year: integer })),
  },
)

const figure = fields('alt', { src: image, caption: optional(text) })
const points = fields('type', { items: list(text), title: optional(text) })

function prototypeUrl(value, path) {
  const parsed = new URL(url(value, path))
  requireField(parsed.origin === 'https://www.figma.com' &&
    /^\/proto\/[a-zA-Z0-9]+(?:\/[\w.-]+)?\/?$/.test(parsed.pathname), path, 'expected a Figma prototype')
  for (const key of ['node-id', 'starting-point-node-id', 'page-id']) {
    const ids = parsed.searchParams.getAll(key)
    requireField(ids.length <= 1 && ids.every(id => /^\d+[:-]\d+$/.test(id)), path, 'invalid Figma node')
  }
  return value
}

function embeddedPrototype({ title, href }) {
  const source = new URL(href)
  const embed = new URL(source.pathname, 'https://embed.figma.com')
  embed.searchParams.set('embed-host', 'angga-portfolio')
  for (const key of ['node-id', 'starting-point-node-id', 'page-id']) {
    if (source.searchParams.has(key)) embed.searchParams.set(key, source.searchParams.get(key))
  }
  embed.searchParams.set('scaling', 'scale-down')
  embed.searchParams.set('content-scaling', 'fixed')
  return { type: 'prototype', title, embedUrl: embed.href, allowFullscreen: true }
}

const blockReaders = {
  summary: fields('type'),
  paragraph: fields('type text', { title: optional(text) }),
  process: fields('type title label', {
    steps: list(fields('label text')),
    takeaway: optional(text),
  }),
  list: points,
  findings: points,
  synthesis: fields('type title attribution', { items: list(fields('finding implication')) }),
  prototype: fields('type title', { href: prototypeUrl }),
  metrics: points,
  image: figure,
  diagram: figure,
  resources: fields('type', { links: list(fields('label', { href: url })) }),
  workflow: fields('type', {
    eyebrow: optional(text),
    title: optional(text),
    lead: optional(text),
    note: optional(text),
    stat: optional(fields('value label source', { context: optional(text) })),
    steps: optional(list(fields('label text', { icon: optional(text) }))),
  }),
  'problem-goal': fields('type', {
    problems: list(fields('title text', { icon: optional(text) })),
    goal: fields('eyebrow title text'),
  }),
  stakeholders: fields('type hubLabel', {
    hubSub: optional(text),
    prompt: optional(text),
    roles: list(fields('id label short title summary detail', { scope: optional(text) })),
  }),
  comparison: fields('type', {
    beforeLabel: optional(text),
    afterLabel: optional(text),
    items: list(fields('topic before after', { icon: optional(text), detail: optional(text) })),
  }),
  checkpoints: fields('type', {
    eyebrow: optional(text),
    prompt: optional(text),
    badge: optional(text),
    steps: list(fields('label title text', { detail: optional(text), tag: optional(text) })),
    outputs: optional(list(fields('title text', { icon: optional(text) }))),
  }),
  categories: fields('type', {
    prompt: optional(text),
    groups: list(fields('id label', {
      summary: optional(text),
      badge: optional(text),
      note: optional(text),
      items: list(fields('title text')),
    })),
  }),
  deliverables: fields('type', {
    status: optional(text),
    items: list(fields('value label tag', { detail: optional(text) })),
    highlights: optional(list(text)),
  }),
  team: fields('type headline', {
    note: optional(text),
    disciplines: list(fields('name', {
      role: optional(text),
      highlight: optional((v, p) => {
        requireField(typeof v === 'boolean', p, 'expected a boolean')
        return v
      }),
    })),
  }),
  'findings-grid': fields('type', {
    title: optional(text),
    items: list(fields('title text', { icon: optional(text) })),
  }),
  'evidence-map': fields('type title attribution', {
    badge: optional(text),
    prompt: optional(text),
    items: list(fields('id topic evidence finding need decision')),
  }),
  'findings-explorer': fields('type sessionSummary disclaimer', {
    prompt: optional(text),
    items: list(fields('id label title observation difficulty recommendation')),
  }),
  'annotated-cover': fields('type', {
    caption: optional(text),
    callouts: list(fields('title text', { icon: optional(text) })),
    boundary: optional(fields('title text')),
  }),
  artifacts: fields('type', {
    layout: optional((value, path) => {
      requireField(['grid', 'wide', 'phones', 'single'].includes(text(value, path)), path, 'invalid gallery layout')
      return value
    }),
    note: optional(text),
    items: list(fields('alt', {
      src: image,
      title: optional(text),
      caption: optional(text),
      surface: optional((value, path) => {
        requireField(['dark', 'light'].includes(text(value, path)), path, 'invalid artifact surface')
        return value
      }),
    })),
  }),
  'evidence-findings': fields('type', {
    items: list(fields('title finding recommendation', {
      media: optional(fields('alt', {
        src: image,
        caption: optional(text),
      })),
    })),
  }),
  'design-system': fields('type title', {
    attribution: optional(text),
    gridScreen: optional(fields('alt', { src: image })),
    productMedia: optional(fields('', {
      ready: fields('alt', { src: image }),
      preorder: fields('alt', { src: image }),
    })),
  }),
}

function readBlock(value, path) {
  const type = value?.type
  requireField(typeof type === 'string' && Object.hasOwn(blockReaders, type), path, 'unsupported block type')
  return { type, ...blockReaders[type](value, path) }
}

const section = fields('id title navLabel visibility', { order: integer, blocks: list(readBlock, 0) })
const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function readSections(value, path) {
  const sections = list(section)(value, path)
  const ids = new Set()
  const orders = new Set()
  for (const [i, item] of sections.entries()) {
    const at = path + '[' + i + ']'
    requireField(identifier.test(item.id) && !ids.has(item.id), at, 'invalid or duplicate section id')
    requireField(item.order > 0 && !orders.has(item.order), at, 'invalid or duplicate section order')
    requireField(['public', 'private', 'pending'].includes(item.visibility), at, 'invalid visibility')
    requireField(item.visibility !== 'public' || item.blocks.length, at, 'empty public section')
    ids.add(item.id)
    orders.add(item.order)
  }
  return sections.sort((a, b) => a.order - b.order)
}

function visibleRecords(records, path) {
  return records.filter(record => {
    requireField(['public', 'private'].includes(record.visibility), path, 'invalid visibility')
    return record.visibility === 'public'
  }).map(({ visibility, ...record }) => record)
}

const projectFields = fields(
  'kind slug name descriptor role period status context audience scope coverLabel card summary',
  {
    order: integer,
    year: integer,
    categories: list(text),
    cover: image,
    coverAlt: optional(text),
    pageTitle: optional(text),
    pageDescription: optional(text),
    client: optional(text),
    type: optional(text),
    domain: optional(text),
    tools: optional(list(text)),
    document: optional(fields('label', { src: asset(/\.pdf$/i) })),
    sections: readSections,
    media: optional(list(figure, 0), []),
    links,
  },
)

export function validateContent(blocks) {
  const sites = blocks.filter(b => b.record?.kind === 'site')
  requireField(sites.length === 1, sites[1]?.location ?? 'CONTENT.md', 'expected exactly one site')
  const { record, location } = sites[0]
  const site = siteFields(record, location)
  for (const key of ['leadership', 'awards']) {
    site[key] = visibleRecords(site[key], location + '.' + key)
  }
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
    const { slug, order, categories } = project
    requireField(identifier.test(slug), path, 'invalid slug')
    requireField(!slugs.has(slug), path, 'duplicate slug')
    requireField(!orders.has(order), path, 'duplicate order')
    requireField(categories.every(c => ['analysis', 'design', 'research'].includes(c)), path, 'invalid categories')
    if (project.document) {
      requireField(new RegExp(`^assets/${slug}/case/[a-z0-9-]+-public\\.pdf$`).test(project.document.src),
        path + '.document.src', 'expected a sanitized public PDF inside assets/<slug>/case/')
    }
    slugs.add(slug)
    orders.add(order)
    projects.push(project)
  }

  const policy = location + '.resourceStatus.verifiedHrefs'
  const verified = new Set(list(url, 0)(record.resourceStatus?.verifiedHrefs, policy))
  const sectionLinks = projects.flatMap(p => p.sections)
    .filter(item => item.visibility === 'public')
    .flatMap(item => item.blocks.flatMap(block => block.type === 'prototype' ? [block] : block.links ?? []))
  const resources = [...sectionLinks, ...site.social, ...site.training, ...projects.flatMap(p => p.links)]
  const known = new Set(resources.map(item => item.href).filter(Boolean))
  for (const href of verified) requireField(known.has(href), policy, 'stale verification entry')

  const approved = item => verified.has(item.href)
  const publicLink = item => approved(item) && !/^https:\/\/(?:www\.|embed\.)?figma\.com\/proto\//i.test(item.href)
  site.social = site.social.filter(approved)
  for (const course of site.training) if (!approved(course)) delete course.href
  for (const project of projects) {
    project.links = project.links.filter(publicLink)
    project.sections = project.sections
      .filter(item => item.visibility === 'public')
      .map(({ visibility, ...item }) => {
        item.blocks = item.blocks.flatMap(block => {
          if (block.type === 'prototype') return approved(block) ? [embeddedPrototype(block)] : []
          if (block.type !== 'resources') return [block]
          const links = block.links.filter(publicLink)
          return links.length ? [{ type: 'resources', links }] : []
        })
        return item
      })
      .filter(item => item.blocks.length)
  }
  projects.sort((a, b) => a.order - b.order)
  return { site, projects }
}
