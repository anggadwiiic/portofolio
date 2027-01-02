import { CaretRight } from '@phosphor-icons/react/dist/ssr/CaretRight'
import { CaseIcon } from './CaseIcons.jsx'

export function ProcessFlow({ block }) {
  const { eyebrow, title, lead, note, stat, steps } = block
  const hasSteps = Array.isArray(steps) && steps.length > 0

  return (
    <div className="cv-workflow">
      <div className={`cv-workflow-top${stat ? ' cv-workflow-top--stat' : ''}`}>
        <div className="cv-workflow-context">
          {eyebrow && <p className="cv-eyebrow mono">{eyebrow}</p>}
          {title && <h3>{title}</h3>}
          {lead && <p className="cv-lead">{lead}</p>}
          {note && <p className="cv-note">{note}</p>}
        </div>

        {stat && (
          <div className="cv-stat-panel">
            <p className="cv-stat-value">{stat.value}</p>
            <p className="cv-stat-label">{stat.label}</p>
            {stat.context && <p className="cv-stat-context">{stat.context}</p>}
            <p className="cv-stat-source mono">{stat.source}</p>
          </div>
        )}
      </div>

      {hasSteps && (
        <ol className="cv-workflow-steps" data-count={steps.length}>
          {steps.map((step, i) => (
            <li key={i} className="cv-workflow-step">
              <div className="cv-workflow-step-head">
                <span className="cv-icon-wrap">
                  <CaseIcon name={step.icon} />
                </span>
                {i < steps.length - 1 && (
                  <CaretRight className="cv-flow-caret" aria-hidden="true" weight="bold" />
                )}
              </div>
              <h4>{step.label}</h4>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export function TeamComposition({ block }) {
  const { headline, note, disciplines } = block

  return (
    <div className="cv-team">
      <div className="cv-team-head">
        <h3>{headline}</h3>
        {note && <p className="cv-team-note">{note}</p>}
      </div>
      <ul className="cv-team-grid" data-count={disciplines.length}>
        {disciplines.map((item, i) => (
          <li
            key={i}
            className={`cv-team-cell${item.highlight ? ' cv-team-cell--highlight' : ''}`}
          >
            <h4>{item.name}</h4>
            {item.role && <span className="cv-team-role mono">{item.role}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
