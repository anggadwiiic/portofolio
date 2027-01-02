import { useId, useState } from 'react'
import { Minus } from '@phosphor-icons/react/dist/ssr/Minus'
import { Plus } from '@phosphor-icons/react/dist/ssr/Plus'
import { CaseIcon } from './CaseIcons.jsx'

export function RequirementsExplorer({ block }) {
  const { groups } = block
  const baseId = useId()
  const [openIds, setOpenIds] = useState(() => new Set(groups[0] ? [groups[0].id] : []))

  function toggleGroup(id) {
    setOpenIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="cv-accordion">
      {groups.map(group => {
        const isOpen = openIds.has(group.id)
        const triggerId = `${baseId}-btn-${group.id}`
        const panelId = `${baseId}-panel-${group.id}`
        return (
          <div key={group.id} className={`cv-acc-item${isOpen ? ' is-open' : ''}`}>
            <h3 className="cv-acc-heading">
              <button
                id={triggerId}
                type="button"
                className="cv-acc-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleGroup(group.id)}
              >
                <span>{group.label}</span>
                <span className="cv-acc-icon" aria-hidden="true">
                  {isOpen ? <Minus weight="bold" /> : <Plus weight="bold" />}
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!isOpen}
              className="cv-acc-panel"
            >
              {group.summary && <p className="cv-acc-summary">{group.summary}</p>}
              <ul className="cv-acc-list">
                {group.items.map((item, i) => (
                  <li key={i} className="cv-acc-row">
                    <h4>{item.title}</h4>
                    <p>{item.text}</p>
                  </li>
                ))}
              </ul>
              {group.note && <p className="cv-acc-note">{group.note}</p>}
            </div>
          </div>
        )
      })}

      <noscript>
        <dl className="cv-noscript-list">
          {groups.slice(1).map(group => (
            <div key={group.id} className="cv-noscript-item">
              <dt>{group.label}</dt>
              <dd>{group.items.map(i => i.title + ' (' + i.text + ')').join(' ')}</dd>
            </div>
          ))}
        </dl>
      </noscript>
    </div>
  )
}

export function DeliverablesStrip({ block }) {
  const { items, highlights } = block

  return (
    <div className="cv-deliverables">
      <ul className="cv-deliverables-grid" data-count={items.length}>
        {items.map((item, i) => (
          <li key={i} className="cv-deliverable-cell">
            <span className="cv-deliverable-tag mono">{item.tag}</span>
            <h3>
              <span className="cv-deliverable-num">{item.value}</span> {item.label}
            </h3>
            {item.detail && <p className="cv-deliverable-detail">{item.detail}</p>}
          </li>
        ))}
      </ul>

      {highlights && highlights.length > 0 && (
        <ul className="cv-highlights-list">
          {highlights.map((text, i) => (
            <li key={i} className="cv-highlight-item">{text}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function FindingsGrid({ block }) {
  const { title, items } = block

  return (
    <div className="cv-findings-grid-wrap">
      {title && <h3 className="case-block-heading">{title}</h3>}
      <ul className="cv-findings-grid" data-count={items.length}>
        {items.map((item, i) => (
          <li key={i} className="cv-finding-cell">
            <span className="cv-icon-wrap">
              <CaseIcon name={item.icon} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ResearchSynthesis({ block, labels }) {
  const { title, attribution, items } = block

  return (
    <div className="cv-synthesis-matrix">
      <div className="cv-synthesis-head">
        <h3>{title}</h3>
        <p className="cv-evidence-attr">{attribution}</p>
      </div>

      <div className="cv-sm-columns mono" aria-hidden="true">
        <span>Theme</span>
        <span>{labels.finding}</span>
        <span className="cv-legend-after">{labels.designDecision}</span>
      </div>

      <ul className="cv-sm-list">
        {items.map(item => (
          <li key={item.id} className="cv-sm-row">
            <div className="cv-sm-topic">
              <h4>{item.topic}</h4>
              <p className="cv-sm-need">{item.need}</p>
            </div>
            <div className="cv-sm-cell">
              <span className="cv-cmp-mobile-label mono">{labels.finding}</span>
              <p>{item.finding}</p>
            </div>
            <div className="cv-sm-cell cv-sm-cell--decision">
              <span className="cv-cmp-mobile-label cv-cmp-mobile-label--after mono">{labels.designDecision}</span>
              <p>{item.decision}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
