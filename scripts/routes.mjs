export const portraitPath = 'media/angga.webp'

export function sitePath(base, path = '') {
  if (!/^\/(?:[\w-]+\/)*$/.test(base)) throw new Error('Use a base like / or /portfolio/')
  return base + path
}

export function routesFor({ site, projects }, base = '/', origin = '') {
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
  const links = projects.map(({ name, slug }) => ({ name, href: sitePath(base, slug + '/') }))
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
    hero: {
      eyebrow: site.sections.portfolio, role: site.heroRole, introduction: site.hero,
      work: site.actions.viewWork, about: site.actions.getToKnowMe,
      pass: site.portrait ? {
        label: site.lanyard.frontLabel,
        role: site.lanyard.role,
        monogram: site.lanyard.backMonogram,
        pause: site.lanyard.pauseLabel,
        enable: site.lanyard.enableLabel,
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
      { name, role, summary, home, label: site.accessibility.home })
  }
  return routes
}
