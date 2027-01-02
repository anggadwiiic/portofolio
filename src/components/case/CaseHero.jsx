import { ArrowDownRight } from '@phosphor-icons/react/dist/ssr/ArrowDownRight'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr/ArrowLeft'
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'
import { Container } from '../layout/Controls.jsx'

function formatFactValue(value) {
  return Array.isArray(value) ? value.join(', ') : value
}

export default function CaseHero({ name, summary, study }) {
  const { slug, descriptor, cover, status, coverLabel, facts, back, labels, actions = [] } = study
  const marker = status || coverLabel

  return (
    <>
      <div className="case-return">
        <Container className="case-return-inner">
          <a className="case-back mono" href={back.href}>
            <span className="case-back-icon" aria-hidden="true">
              <ArrowLeft weight="bold" />
            </span>
            <span>{back.label}</span>
          </a>
        </Container>
      </div>

      <section className="case-hero" data-case={slug} aria-labelledby="case-title">
        {cover && (
          <div className="case-hero-media" aria-hidden="true">
            <img
              src={cover.src}
              alt=""
              width={cover.width}
              height={cover.height}
              decoding="async"
              fetchPriority="high"
            />
            <div className="case-hero-scrim" />
          </div>
        )}

        <Container className="case-hero-inner">
          <div className="case-hero-copy">
            <p className="case-eyebrow mono">
              <span className="case-eyebrow-label">{labels.eyebrow}</span>
              {marker && (
                <>
                  <span className="case-eyebrow-sep" aria-hidden="true">·</span>
                  <span className="case-eyebrow-status">{marker}</span>
                </>
              )}
            </p>

            <h1 id="case-title" className="case-title">
              {name} <span className="case-descriptor">{descriptor}</span>
            </h1>

            <p className="case-lead">{summary}</p>

            {actions.length > 0 && (
              <div className="case-hero-actions">
                {actions.map((item, i) => (
                  <a
                    key={i}
                    className={`action ${item.variant === 'primary' ? 'primary' : 'secondary'}`}
                    href={item.href}
                    {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {item.label}
                    {item.external
                      ? <ArrowUpRight aria-hidden="true" weight="bold" />
                      : <ArrowDownRight aria-hidden="true" weight="bold" />}
                  </a>
                ))}
              </div>
            )}
          </div>

          {facts.length > 0 && (
            <dl className="case-facts" data-count={facts.length}>
              {facts.map(fact => (
                <div key={fact.key} className="case-fact">
                  <dt className="mono">{fact.label}</dt>
                  <dd>{formatFactValue(fact.value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </Container>
      </section>
    </>
  )
}
