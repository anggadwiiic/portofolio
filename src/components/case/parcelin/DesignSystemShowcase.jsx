import { useEffect, useId, useState } from 'react'
import ColorPalette from './ColorPalette.jsx'
import ComponentShowcase from './ComponentShowcase.jsx'
import LayoutGrid from './LayoutGrid.jsx'
import TypographyShowcase from './TypographyShowcase.jsx'

const TABS = [
  { id: 'colors', label: 'Colors' },
  { id: 'typography', label: 'Typography' },
  { id: 'grid', label: 'Layout Grid' },
  { id: 'components', label: 'Components' },
]

export default function DesignSystemShowcase({ block }) {
  const { title, attribution, gridScreen, productMedia } = block
  const [activeTab, setActiveTab] = useState('colors')
  const baseId = useId()

  useEffect(() => {
    import('@fontsource-variable/nunito')
  }, [])

  function onTabKeyDown(event, index) {
    let next = -1
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = TABS.length - 1
    if (next < 0) return
    event.preventDefault()
    setActiveTab(TABS[next].id)
    document.getElementById(`${baseId}-tab-${TABS[next].id}`)?.focus()
  }

  return (
    <div className="pds">
      <div className="pds-head">
        <h3>{title}</h3>
        {attribution && <p className="pds-attribution">{attribution}</p>}
      </div>

      <div className="pds-tablist" role="tablist" aria-label={title}>
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              className={`pds-tab mono${selected ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={e => onTabKeyDown(e, index)}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeTab}`}
        className="pds-panel"
      >
        {activeTab === 'colors' && <ColorPalette />}
        {activeTab === 'typography' && <TypographyShowcase />}
        {activeTab === 'grid' && <LayoutGrid gridScreen={gridScreen} />}
        {activeTab === 'components' && <ComponentShowcase productMedia={productMedia} />}
      </div>

      <noscript>
        <dl className="cv-noscript-list">
          <div className="cv-noscript-item">
            <dt>Colors</dt>
            <dd>Primary Main #EAB450 (60%), Neutral Normal #FFFEFD (30%), Accent Main #176B4D (10%).</dd>
          </div>
          <div className="cv-noscript-item">
            <dt>Typography</dt>
            <dd>Nunito across Heading Large (36/44), Medium (32/40), Small (28/36) and Paragraph Large (18/24), Medium (16/20), Small (12/16).</dd>
          </div>
          <div className="cv-noscript-item">
            <dt>Layout Grid</dt>
            <dd>Mobile 4 columns, 20px margins, 15px gutters.</dd>
          </div>
          <div className="cv-noscript-item">
            <dt>Components</dt>
            <dd>Buttons, Text Fields, Bottom Navigation, Selection Controls, Ready and Pre-Order Product Cards, and 4-step Order Progress.</dd>
          </div>
        </dl>
      </noscript>
    </div>
  )
}
