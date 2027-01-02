import { useId, useState } from 'react'
import { CaseIcon } from './CaseIcons.jsx'

function formatIndex(n) {
  return String(n).padStart(2, '0')
}

export default function InteractiveCheckpoints({ block }) {
  const { eyebrow = 'Stage', steps, outputs } = block
  const [activeIndex, setActiveIndex] = useState(0)
  const baseId = useId()
  const active = steps[activeIndex] ?? steps[0]

  function onKeyDown(event, index) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' &&
        event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const dir = (event.key === 'ArrowDown' || event.key === 'ArrowRight') ? 1 : -1
    const next = (index + dir + steps.length) % steps.length
    setActiveIndex(next)
    document.getElementById(`${baseId}-tab-${next}`)?.focus()
  }

  return (
    <div className="cv-checkpoints">
      <div className="cv-checkpoints-main">
        <div className="cv-checkpoints-tabs" role="tablist" aria-label={eyebrow}>
          {steps.map((step, i) => {
            const selected = i === activeIndex
            return (
              <button
                key={i}
                id={`${baseId}-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                className={`cv-checkpoint-tab${selected ? ' is-active' : ''}`}
                onClick={() => setActiveIndex(i)}
                onKeyDown={e => onKeyDown(e, i)}
              >
                <span className="cv-tab-num mono">{formatIndex(i + 1)}</span>
                <span className="cv-tab-label">{step.label}</span>
              </button>
            )
          })}
        </div>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeIndex}`}
          className="cv-checkpoint-panel"
        >
          {active.tag && <span className="cv-eyebrow mono">{active.tag}</span>}
          <h3>{active.title}</h3>
          <p className="cv-checkpoint-text">{active.text}</p>
          {active.detail && <p className="cv-checkpoint-detail">{active.detail}</p>}
        </div>
      </div>

      {outputs && outputs.length > 0 && (
        <ul className="cv-outputs-strip" data-count={outputs.length}>
          {outputs.map((out, i) => (
            <li key={i} className="cv-output-cell">
              <span className="cv-icon-wrap">
                <CaseIcon name={out.icon} />
              </span>
              <h4>{out.title}</h4>
              <p>{out.text}</p>
            </li>
          ))}
        </ul>
      )}

      <noscript>
        <dl className="cv-noscript-list">
          {steps.map((step, i) => (
            <div key={i} className="cv-noscript-item">
              <dt>{formatIndex(i + 1)} · {step.title}</dt>
              <dd>{step.text}{step.detail ? ' ' + step.detail : ''}</dd>
            </div>
          ))}
        </dl>
      </noscript>
    </div>
  )
}
