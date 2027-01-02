import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'
import { Container } from '../layout/Controls.jsx'

export default function RelatedProjects({ related, back, labels }) {
  if (!related?.length) return null

  return (
    <section className="case-related" aria-labelledby="case-related-title">
      <Container>
        <div className="case-related-top">
          <div>
            <span className="section-label mono" aria-hidden="true">{labels.relatedEyebrow}</span>
            <h2 id="case-related-title" className="case-related-title">{labels.relatedHeading}</h2>
          </div>
          <a className="case-all-work mono" href={back.href}>
            <span>{labels.allWork}</span>
            <span className="case-circle-arrow" aria-hidden="true">
              <ArrowUpRight weight="bold" />
            </span>
          </a>
        </div>

        <ul className="case-related-grid">
          {related.map(project => (
            <li key={project.slug}>
              <a className="case-related-card" href={project.href}>
                {project.image && (
                  <div className="case-related-thumb">
                    <img
                      src={project.image.src}
                      alt=""
                      width={project.image.width}
                      height={project.image.height}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                )}
                <div className="case-related-copy">
                  <span className="case-related-meta mono">{project.coverLabel}</span>
                  <h3>{project.name}</h3>
                  <p>{project.card}</p>
                </div>
                <span className="case-circle-arrow case-related-arrow" aria-hidden="true">
                  <ArrowUpRight weight="bold" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
