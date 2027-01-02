import { useState } from 'react'

export default function LayoutGrid({ gridScreen }) {
  const [showGrid, setShowGrid] = useState(true)

  return (
    <div className="pds-grid-view">
      <div className="pds-grid-info">
        <dl className="pds-grid-specs">
          <div className="pds-grid-spec">
            <dt className="mono">Columns</dt>
            <dd>4</dd>
          </div>
          <div className="pds-grid-spec">
            <dt className="mono">Margin</dt>
            <dd>20px</dd>
          </div>
          <div className="pds-grid-spec">
            <dt className="mono">Gutter</dt>
            <dd>15px</dd>
          </div>
        </dl>

        <div className="pds-grid-toggle-row">
          <button
            type="button"
            role="switch"
            aria-checked={showGrid}
            className={`pds-grid-switch${showGrid ? ' is-on' : ''}`}
            onClick={() => setShowGrid(prev => !prev)}
          >
            <span className="pds-grid-switch-track" aria-hidden="true">
              <span className="pds-grid-switch-thumb" />
            </span>
            <span className="mono">Grid Overlay</span>
          </button>
        </div>
      </div>

      <div className="pds-grid-stage">
        <div className="pds-phone-frame">
          {gridScreen && (
            <img
              src={gridScreen.src}
              alt={gridScreen.alt}
              width={gridScreen.width}
              height={gridScreen.height}
              loading="lazy"
              decoding="async"
            />
          )}
          <div
            className={`pds-grid-overlay${showGrid ? ' is-visible' : ''}`}
            aria-hidden="true"
          >
            <span className="pds-grid-col" />
            <span className="pds-grid-col" />
            <span className="pds-grid-col" />
            <span className="pds-grid-col" />
          </div>
        </div>
      </div>
    </div>
  )
}
