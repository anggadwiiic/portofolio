import { useRef, useState } from 'react'
import { MagnifyingGlassPlus } from '@phosphor-icons/react/dist/ssr/MagnifyingGlassPlus'
import MediaViewer from './MediaViewer.jsx'

export function ArtifactGallery({ block }) {
  const { layout = 'grid', items, note } = block
  const [viewerIndex, setViewerIndex] = useState(-1)
  const triggerRef = useRef(null)

  function openViewer(event, idx) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    triggerRef.current = event.currentTarget
    setViewerIndex(idx)
  }

  return (
    <div className="cv-gallery-wrap">
      <div className={`cv-gallery cv-gallery--${layout}`} data-count={items.length}>
        {items.map((item, i) => (
          <figure key={i} className="cv-artifact">
            <a
              href={item.src}
              target="_blank"
              rel="noopener noreferrer"
              className={`cv-artifact-trigger${item.surface === 'light' ? ' cv-artifact-trigger--light' : ''}`}
              aria-label={item.title || item.alt}
              onClick={e => openViewer(e, i)}
            >
              <img
                src={item.src}
                alt={item.alt}
                width={item.width}
                height={item.height}
                loading="lazy"
                decoding="async"
              />
              <span className="cv-zoom-affordance" aria-hidden="true">
                <MagnifyingGlassPlus weight="bold" />
              </span>
            </a>
            {(item.title || item.caption) && (
              <figcaption className="cv-artifact-caption">
                {item.title && <span className="cv-artifact-title">{item.title}</span>}
                {item.caption && <span className="cv-artifact-text">{item.caption}</span>}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {note && <p className="cv-gallery-note">{note}</p>}

      {viewerIndex >= 0 && (
        <MediaViewer
          items={items}
          index={viewerIndex}
          onClose={() => setViewerIndex(-1)}
          onNavigate={setViewerIndex}
          returnFocusTo={triggerRef.current}
        />
      )}
    </div>
  )
}

export function EvidenceFindings({ block, labels }) {
  const { items } = block
  const mediaItems = items.filter(item => item.media).map(item => ({
    ...item.media,
    title: item.title,
    caption: item.media.caption || item.finding,
  }))
  const [viewerIndex, setViewerIndex] = useState(-1)
  const triggerRef = useRef(null)

  function openMedia(event, mediaItem) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const idx = mediaItems.findIndex(m => m.src === mediaItem.src)
    if (idx < 0) return
    triggerRef.current = event.currentTarget
    setViewerIndex(idx)
  }

  return (
    <div className="cv-evidence-findings">
      <ul className="cv-ef-list">
        {items.map((item, i) => (
          <li key={i} className={`cv-ef-row${item.media ? ' cv-ef-row--media' : ''}`}>
            {item.media && (
              <a
                href={item.media.src}
                target="_blank"
                rel="noopener noreferrer"
                className="cv-ef-thumb"
                aria-label={item.title}
                onClick={e => openMedia(e, item.media)}
              >
                <img
                  src={item.media.src}
                  alt={item.media.alt}
                  width={item.media.width}
                  height={item.media.height}
                  loading="lazy"
                  decoding="async"
                />
                <span className="cv-zoom-affordance" aria-hidden="true">
                  <MagnifyingGlassPlus weight="bold" />
                </span>
              </a>
            )}

            <div className="cv-ef-content">
              <h3>{item.title}</h3>
              <dl className="cv-ef-pairs">
                <div className="cv-ef-pair">
                  <dt className="mono">{labels.finding}</dt>
                  <dd>{item.finding}</dd>
                </div>
                <div className="cv-ef-pair cv-ef-pair--rec">
                  <dt className="mono">{labels.recommendation}</dt>
                  <dd>{item.recommendation}</dd>
                </div>
              </dl>
            </div>
          </li>
        ))}
      </ul>

      {viewerIndex >= 0 && (
        <MediaViewer
          items={mediaItems}
          index={viewerIndex}
          onClose={() => setViewerIndex(-1)}
          onNavigate={setViewerIndex}
          returnFocusTo={triggerRef.current}
        />
      )}
    </div>
  )
}