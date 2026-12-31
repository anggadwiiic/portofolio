export function sitePath(base, path = '') {
  if (!/^\/(?:[\w-]+\/)*$/.test(base)) throw new Error('Use a base like / or /portfolio/')
  return base + path
}

export function routesFor({ site, projects }, base = '/', origin = '') {
  if (origin && (new URL(origin).origin !== origin || !/^https?:\/\//.test(origin))) {
    throw new Error('SITE_ORIGIN must contain only the HTTP(S) origin')
  }
  const home = sitePath(base)
  const links = projects.map(({ name, slug }) => ({ name, href: sitePath(base, slug + '/') }))
  const routes = new Map()
  const titles = new Set()
  function add(slug, title, description, data) {
    if (titles.has(title)) throw new Error('Duplicate page title')
    titles.add(title)
    const path = slug ? '/' + slug + '/' : '/'
    routes.set(path, {
      title, description, data,
      canonical: origin ? origin + sitePath(base, path.slice(1)) : undefined,
    })
  }
  add('', site.title, site.description, {
    name: site.name, role: site.role, label: site.sections.work, links,
  })
  for (const project of projects) {
    const { slug, name, descriptor, role, summary } = project
    add(slug, project.pageTitle ?? [name, descriptor, site.name].join(' | '),
      project.pageDescription ?? summary,
      { name, role, summary, home, label: site.accessibility.home })
  }
  return routes
}
