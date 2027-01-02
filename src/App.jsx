import Header from './components/layout/Header.jsx'
import Hero from './components/home/Hero.jsx'
import SelectedWork from './components/home/SelectedWork.jsx'
import CaseStudy from './components/case/CaseStudy.jsx'
import Footer from './components/layout/Footer.jsx'
import { Container, SectionLabel } from './components/layout/Controls.jsx'

export default function App({ page }) {
  return (
    <>
      <Header layout={page.layout} isCase={!page.links} />
      <main id="main" tabIndex={-1}>
        {page.links ? (
          <>
            <Hero page={page} />
            <SelectedWork page={page} />
            <Container className="section verification">
              <div id="about" tabIndex={-1}>
                <SectionLabel>{page.layout.navigation.about}</SectionLabel>
                <p>{page.about}</p>
              </div>
            </Container>
          </>
        ) : (
          <CaseStudy page={page} />
        )}
      </main>
      <Footer layout={page.layout} />
    </>
  )
}
