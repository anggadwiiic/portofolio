import { ArrowRight } from '@phosphor-icons/react/dist/ssr/ArrowRight'
import { CaseIcon } from './CaseIcons.jsx'

export default function WorkflowComparison({ block, labels }) {
  const { beforeLabel, afterLabel, items } = block
  const beforeHeading = beforeLabel || labels.before
  const afterHeading = afterLabel || labels.after

  return (
    <div className="cv-comparison">
      <div className="cv-comparison-header mono" aria-hidden="true">
        <span>Area</span>
        <span>{beforeHeading}</span>
        <span className="cv-legend-after">{afterHeading}</span>
      </div>

      <ul className="cv-comparison-list">
        {items.map((item, i) => (
          <li key={i} className="cv-comparison-row">
            <div className="cv-comparison-topic">
              <span className="cv-icon-wrap">
                <CaseIcon name={item.icon} />
              </span>
              <h3>{item.topic}</h3>
            </div>

            <div className="cv-cmp-text cv-cmp-text--before">
              <span className="cv-cmp-mobile-label mono">{beforeHeading}</span>
              <p>{item.before}</p>
            </div>

            <div className="cv-cmp-text cv-cmp-text--after">
              <span className="cv-cmp-mobile-label cv-cmp-mobile-label--after mono">{afterHeading}</span>
              <ArrowRight className="cv-cmp-inline-arrow" aria-hidden="true" weight="bold" />
              <p>{item.after}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
