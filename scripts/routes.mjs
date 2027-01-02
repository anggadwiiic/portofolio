import sharp from 'sharp'

export const portraitPath = 'media/angga.webp'

export async function publicCovers(projects) {
  const covers = new Map()
  for (const { slug, cover, coverAlt } of projects) {
    if (!cover) continue
    if (cover !== `assets/${slug}/cover.webp` || !coverAlt) throw new Error('Invalid public cover for ' + slug)
    const { format, width, height } = await sharp(cover).metadata()
    if (format !== 'webp') throw new Error('Expected WebP for ' + slug)
    covers.set(`media/${slug}/cover.webp`, { source: cover, width, height })
  }
  return covers
}

export function publicDocuments(projects) {
  const docs = new Map()
  for (const { slug, document } of projects) {
    if (!document) continue
    if (!new RegExp(`^assets/${slug}/case/[a-z0-9-]+-public\\.pdf$`).test(document.src)) {
      throw new Error('Unapproved public document for ' + slug)
    }
    const path = document.src.replace(/^assets\//, 'media/')
    docs.set(path, { source: document.src, mime: 'application/pdf' })
  }
  return docs
}

function collectBlockImages(sections) {
  const images = []
  for (const section of sections) {
    for (const block of section.blocks) {
      if (block.src) images.push(block)
      if (block.type === 'artifacts') images.push(...block.items)
      if (block.type === 'evidence-findings') {
        for (const item of block.items) {
          if (item.media?.src) images.push(item.media)
        }
      }
      if (block.type === 'design-system') {
        if (block.gridScreen?.src) images.push(block.gridScreen)
        if (block.productMedia?.ready?.src) images.push(block.productMedia.ready)
        if (block.productMedia?.preorder?.src) images.push(block.productMedia.preorder)
      }
    }
  }
  return images
}

export async function publicMedia(projects) {
  const files = await publicCovers(projects)
  for (const { slug, media, sections } of projects) {
    const figures = collectBlockImages(sections)
    for (const { src } of [...media, ...figures]) {
      if (!src.startsWith(`assets/${slug}/case/`)) throw new Error('Unapproved case media for ' + slug)
      const path = src.replace(/^assets\//, 'media/')
      if (files.has(path)) continue
      const { width, height, format } = await sharp(src).metadata()
      const mime = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', heif: 'image/avif' }[format]
      if (!mime || !width || !height) throw new Error('Invalid case image for ' + slug)
      files.set(path, { source: src, width, height, mime })
    }
  }
  return files
}

function caseData(project, site, cards, base, files, docs) {
  const { slug, descriptor, period, status, context, audience, scope, client, type, domain, tools } = project
  function toFigure({ src, alt, caption, type, title, surface }) {
    const path = src.replace(/^assets\//, 'media/')
    const file = files.get(path)
    if (!file || file.source !== src) throw new Error('Missing public case image for ' + slug)
    return {
      ...(type && { type }),
      src: sitePath(base, path),
      width: file.width,
      height: file.height,
      alt,
      ...(title && { title }),
      ...(caption && { caption }),
      ...(surface && { surface }),
    }
  }
  function mapBlock(block) {
    if (block.src) return toFigure(block)
    if (block.type === 'artifacts') {
      return { ...block, items: block.items.map(toFigure) }
    }
    if (block.type === 'evidence-findings') {
      return {
        ...block,
        items: block.items.map(item => (item.media ? { ...item, media: toFigure(item.media) } : item)),
      }
    }
    if (block.type === 'design-system') {
      return {
        ...block,
        ...(block.gridScreen && { gridScreen: toFigure(block.gridScreen) }),
        ...(block.productMedia && {
          productMedia: {
            ready: toFigure(block.productMedia.ready),
            preorder: toFigure(block.productMedia.preorder),
          },
        }),
      }
    }
    return block
  }
  const sections = project.sections.map(({ id, title, navLabel, blocks }) => ({
    id, title, navLabel, blocks: blocks.map(mapBlock),
  }))

  const actions = []
  const promotedHrefs = new Set()
  if (project.links.length > 0) {
    const primary = project.links[0]
    actions.push({
      label: site.caseStudy.visitWebsite,
      href: primary.href,
      variant: 'primary',
      external: true,
    })
    promotedHrefs.add(primary.href)
  }
  const protoSection = sections.find(s => s.blocks.some(b => b.type === 'prototype'))
  if (protoSection) {
    actions.push({
      label: site.caseStudy.viewPrototype,
      href: '#' + protoSection.id,
      variant: actions.length ? 'secondary' : 'primary',
      external: false,
    })
  }
  if (project.document) {
    const docPath = project.document.src.replace(/^assets\//, 'media/')
    if (docs.has(docPath)) {
      actions.push({
        label: project.document.label || site.caseStudy.viewDocument,
        href: sitePath(base, docPath),
        variant: 'secondary',
        external: true,
      })
    }
  }

  const index = cards.findIndex(card => card.slug === slug)
  const others = [...cards.slice(index + 1), ...cards.slice(0, index)].slice(0, 2)
  return {
    slug, descriptor, context, audience, scope, cover: cards[index].image, coverLabel: project.coverLabel,
    status, labels: site.caseStudy, actions,
    facts: Object.entries({ client, type, role: project.role, period, status, domain, tools })
      .filter(([, value]) => value != null)
      .map(([key, value]) => ({ key, label: site.caseFacts[key], value })),
    sections, navigation: project.navigation, media: project.media.map(toFigure),
    resources: project.links.filter(link => !promotedHrefs.has(link.href)),
    related: others,
    back: { href: sitePath(base, '#work'), label: site.actions.backToWork },
  }
}

export function sitePath(base, path = '') {
  if (!/^\/(?:[\w-]+\/)*$/.test(base)) throw new Error('Use a base like / or /portfolio/')
  return base + path
}

export function routesFor({ site, projects }, base = '/', origin = '', files = new Map(), docs = publicDocuments(projects)) {
  if (origin && (new URL(origin).origin !== origin || !/^https?:\/\//.test(origin))) {
    throw new Error('SITE_ORIGIN must contain only the HTTP(S) origin')
  }
  const home = sitePath(base)
  const layout = {
    home, year: new Date().getFullYear(),
    name: site.name, wordmark: site.shortName, role: site.role,
    navRole: site.navRole,
    location: site.location, availability: site.availability,
    navigation: site.navigation, accessibility: site.accessibility,
    invitation: site.contactHeading, email: site.email,
    mail: 'mailto:' + site.email + '?subject=' + encodeURIComponent(site.contactSubject),
    social: site.social,
  }
  const links = projects.map(({ name, slug, role, year, card, categories, coverLabel, coverAlt }) => {
    const path = `media/${slug}/cover.webp`
    const cover = files.get(path)
    return {
      name, slug, role, year, card, categories, coverLabel, href: sitePath(base, slug + '/'),
      image: cover ? {
        src: sitePath(base, path), alt: coverAlt, width: cover.width, height: cover.height,
      } : null,
    }
  })
  const routes = new Map()
  const titles = new Set()
  function add(slug, title, description, data) {
    if (titles.has(title)) throw new Error('Duplicate page title')
    titles.add(title)
    const path = slug ? '/' + slug + '/' : '/'
    routes.set(path, {
      title, description, data: { ...data, layout },
      canonical: origin ? origin + sitePath(base, path.slice(1)) : undefined,
    })
  }
  add('', site.title, site.description, {
    name: site.name, role: site.role, label: site.sections.work, links,
    workIntro: site.workIntro, filters: site.filters,
    hero: {
      eyebrow: site.sections.portfolio, role: site.heroRole, introduction: site.hero,
      work: site.actions.viewWork, about: site.actions.getToKnowMe,
      pass: site.portrait ? {
        label: site.lanyard.frontLabel,
        role: site.lanyard.role,
        src: sitePath(base, portraitPath),
        alt: site.portrait.alt,
      } : null,
    },
    about: site.aboutHeading,
  })
  for (const project of projects) {
    const { slug, name, descriptor, role, summary } = project
    add(slug, project.pageTitle ?? [name, descriptor, site.name].join(' | '),
      project.pageDescription ?? summary,
      { name, role, summary, home, label: site.accessibility.home,
        study: caseData(project, site, links, base, files, docs) })
  }
  return routes
}
