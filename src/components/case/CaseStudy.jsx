import { useEffect, useRef } from 'react'
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'
import { Container } from '../layout/Controls.jsx'
import CaseHero from './CaseHero.jsx'
import ChapterNav from './ChapterNav.jsx'
import RelatedProjects from './RelatedProjects.jsx'
import SectionBlocks from './SectionBlocks.jsx'

export default function CaseStudy({ page }) {
  const { name, summary, study, layout: { accessibility } } = page
  const articleRef = useRef(null)

  useEffect(() => {
    const root = articleRef.current
    if (!root) return undefined
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const navType = performance.getEntriesByType('navigation')[0]?.type
    let observer

    function clearReveal() {
      observer?.disconnect()
      for (const node of root.querySelectorAll('[data-case-reveal]')) {
        delete node.dataset.caseReveal
      }
    }

    if (!reduced.matches && !window.location.hash && window.scrollY < 40 &&
        navType !== 'back_forward' && 'IntersectionObserver' in window) {
      const chapters = Array.from(root.querySelectorAll('.case-chapter'))
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.12) continue
          delete entry.target.dataset.caseReveal
          observer.unobserve(entry.target)
        }
      }, { threshold: 0.12 })
      for (const chapter of chapters) {
        chapter.dataset.caseReveal = ''
        observer.observe(chapter)
      }
    }

    reduced.addEventListener('change', clearReveal)
    window.addEventListener('pagehide', clearReveal)
    return () => {
      clearReveal()
      reduced.removeEventListener('change', clearReveal)
      window.removeEventListener('pagehide', clearReveal)
    }
  }, [study.slug])

  return (
    <div className="case-page">
      <CaseHero name={name} summary={summary} study={study} />
      <ChapterNav navigation={study.navigation} label={accessibility.chapterNavigation} />

      <article ref={articleRef} className="case-article">
        {study.sections.map((section, index) => (
          <SectionBlocks key={section.id} section={section} index={index} study={study} />
        ))}

        {study.media.length > 0 && (
          <section className="case-chapter case-chapter--media" aria-label={name}>
            <Container>
              <div className="case-media-gallery">
                {study.media.map((item, i) => (
                  <figure key={i} className="case-figure">
                    <div className="case-figure-frame">
                      <img
                        src={item.src}
                        alt={item.alt}
                        width={item.width}
                        height={item.height}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    {item.caption && <figcaption>{item.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </Container>
          </section>
        )}

        {study.resources.length > 0 && (
          <section className="case-chapter case-chapter--resources" aria-labelledby="case-resources-title">
            <Container className="case-chapter-grid">
              <div className="case-chapter-head">
                <h2 id="case-resources-title">{study.labels.resources}</h2>
              </div>
              <div className="case-chapter-body">
                <ul className="case-resource-list">
                  {study.resources.map((link, i) => (
                    <li key={i}>
                      <a className="case-resource-link mono" href={link.href} target="_blank" rel="noopener noreferrer">
                        <span>{link.label}</span>
                        <ArrowUpRight aria-hidden="true" weight="bold" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </Container>
          </section>
        )}
      </article>

      <RelatedProjects related={study.related} back={study.back} labels={study.labels} />
    </div>
  )
}
