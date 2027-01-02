import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowsIn } from '@phosphor-icons/react/dist/ssr/ArrowsIn'
import { ArrowsOut } from '@phosphor-icons/react/dist/ssr/ArrowsOut'

export default function PrototypeStage({ block, labels }) {
  const stageRef = useRef(null)
  const buttonRef = useRef(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [fallbackFs, setFallbackFs] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const exitFallback = useCallback(() => {
    setFallbackFs(false)
    setFullscreen(false)
    requestAnimationFrame(() => buttonRef.current?.focus({ preventScroll: true }))
  }, [])

  useEffect(() => {
    function onFsChange() {
      const active = document.fullscreenElement === stageRef.current
      setFullscreen(active)
      if (!active) {
        setFallbackFs(false)
        requestAnimationFrame(() => buttonRef.current?.focus({ preventScroll: true }))
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  useEffect(() => {
    if (!fallbackFs) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.dataset.caseFullscreen = 'true'
    function onKeyDown(event) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      exitFallback()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previous
      delete document.body.dataset.caseFullscreen
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [fallbackFs, exitFallback])

  async function toggleFullscreen() {
    const node = stageRef.current
    if (!node) return
    if (document.fullscreenElement === node) {
      await document.exitFullscreen?.().catch(() => {})
      return
    }
    if (fallbackFs) {
      exitFallback()
      return
    }
    if (node.requestFullscreen) {
      try {
        await node.requestFullscreen()
        return
      } catch {
        // Fall back to viewport-filling fixed stage if native Fullscreen API is blocked.
      }
    }
    setFallbackFs(true)
    setFullscreen(true)
  }

  return (
    <div
      ref={stageRef}
      className="case-prototype"
      data-fallback-fullscreen={fallbackFs ? 'true' : undefined}
    >
      <div className="case-prototype-viewport" data-loaded={loaded ? 'true' : 'false'}>
        {!loaded && (
          <div className="case-prototype-loading mono" aria-hidden="true">
            {labels.prototypeLoading}
          </div>
        )}
        <iframe
          src={block.embedUrl}
          title={block.title}
          loading="lazy"
          allow="fullscreen"
          allowFullScreen
          onLoad={() => setLoaded(true)}
        />
      </div>
      <div className="case-prototype-bar">
        <span className="case-prototype-title mono">{block.title}</span>
        <button
          ref={buttonRef}
          type="button"
          className="case-prototype-toggle mono"
          aria-pressed={fullscreen}
          onClick={toggleFullscreen}
        >
          {fullscreen ? <ArrowsIn aria-hidden="true" weight="bold" /> : <ArrowsOut aria-hidden="true" weight="bold" />}
          <span>{fullscreen ? labels.exitFullscreen : labels.fullscreen}</span>
        </button>
      </div>
      <noscript>
        <p className="case-prototype-noscript">{labels.prototypeNote}</p>
      </noscript>
    </div>
  )
}
