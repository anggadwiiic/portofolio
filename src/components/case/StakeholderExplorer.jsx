import { useState } from 'react'

export default function StakeholderExplorer({ block }) {
  const { hubLabel, hubSub, roles } = block
  const [activeId, setActiveId] = useState(roles[0]?.id ?? '')
  const active = roles.find(r => r.id === activeId) ?? roles[0]

  return (
    <div className="cv-stakeholders">
      <div className="cv-stakeholders-stage">
        <div className="cv-stakeholders-hub" aria-hidden="true">
          <div className="cv-hub-circle">
            <span className="cv-hub-label mono">{hubLabel}</span>
            {hubSub && <span className="cv-hub-sub">{hubSub}</span>}
          </div>
        </div>

        <div className="cv-stakeholders-nodes" role="group" aria-label={hubLabel}>
          {roles.map(role => {
            const selected = role.id === active.id
            return (
              <button
                key={role.id}
                type="button"
                className={`cv-role-node${selected ? ' is-active' : ''}`}
                aria-pressed={selected}
                onClick={() => setActiveId(role.id)}
              >
                <span className="cv-role-label mono">{role.label}</span>
                <span className="cv-role-short">{role.short}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="cv-stakeholders-detail" aria-live="polite">
        <h3>{active.title}</h3>
        <p className="cv-detail-summary">{active.summary}</p>
        <p className="cv-detail-text">{active.detail}</p>
        {active.scope && <p className="cv-detail-scope mono">{active.scope}</p>}
      </div>

      <noscript>
        <dl className="cv-noscript-list">
          {roles.map(role => (
            <div key={role.id} className="cv-noscript-item">
              <dt>{role.title}</dt>
              <dd>{role.summary} {role.detail}</dd>
            </div>
          ))}
        </dl>
      </noscript>
    </div>
  )
}
