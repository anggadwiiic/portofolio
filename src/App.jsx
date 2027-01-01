import Header from './components/layout/Header.jsx'
import Hero from './components/home/Hero.jsx'
import Footer from './components/layout/Footer.jsx'
import { Container, SectionLabel, Status } from './components/layout/Controls.jsx'

function ProjectList({ page }) {
  return (
    <>
      <nav id="work" tabIndex={-1} aria-label={page.label} className="verify-links">
        <SectionLabel>{page.label}</SectionLabel>
        <ul>
          {page.links.map(({ name, href }) => <li key={href}><a href={href}>{name}</a></li>)}
        </ul>
      </nav>
      <div id="about" tabIndex={-1}>
        <SectionLabel>{page.layout.navigation.about}</SectionLabel>
        <p>{page.about}</p>
      </div>
    </>
  )
}

function CaseStudy({ page }) {
  return (
    <div className="verify-links">
      <p>{page.summary}</p>
      <a href={page.home}>{page.label}</a>
    </div>
  )
}

export default function App({ page }) {
  return (
    <>
      <Header layout={page.layout} isCase={!page.links} />
      <main id="main" tabIndex={-1}>
        {page.links && <Hero page={page} />}
        <Container className="section verification">
          {page.links ? <ProjectList page={page} /> : (
            <>
              <div>
                <h1>{page.name}</h1>
                <p>{page.role}</p>
                <Status>{page.layout.availability}</Status>
              </div>
              <CaseStudy page={page} />
            </>
          )}
        </Container>
      </main>
      <Footer layout={page.layout} />
    </>
  )
}
