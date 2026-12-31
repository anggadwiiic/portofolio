function ProjectList({ page }) {
  return (
    <nav aria-label={page.label}>
      <h2 className="mb-3 font-mono">{page.label}</h2>
      <ul className="space-y-2">
        {page.links.map(({ name, href }) => <li key={href}><a href={href}>{name}</a></li>)}
      </ul>
    </nav>
  )
}

function CaseStudy({ page }) {
  return (
    <>
      <p>{page.summary}</p>
      <a href={page.home}>{page.label}</a>
    </>
  )
}

export default function App({ page }) {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-12">
      <h1 className="text-3xl font-semibold">{page.name}</h1>
      <p className="font-mono">{page.role}</p>
      {page.links ? <ProjectList page={page} /> : <CaseStudy page={page} />}
    </main>
  )
}
