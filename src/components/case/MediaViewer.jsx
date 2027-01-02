import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr/ArrowCounterClockwise'
import { ArrowsIn } from '@phosphor-icons/react/dist/ssr/ArrowsIn'
import { ArrowsOut } from '@phosphor-icons/react/dist/ssr/ArrowsOut'
import { CaretLeft } from '@phosphor-icons/react/dist/ssr/CaretLeft'
import { CaretRight } from '@phosphor-icons/react/dist/ssr/CaretRight'
import { MagnifyingGlassMinus } from '@phosphor-icons/react/dist/ssr/MagnifyingGlassMinus'
import { MagnifyingGlassPlus } from '@phosphor-icons/react/dist/ssr/MagnifyingGlassPlus'
import { X } from '@phosphor-icons/react/dist/ssr/X'

const MIN_ZOOM = 1
const MAX_ZOOM = 3
const ZOOM_STEP = 0.5

export default function MediaViewer({ items, index, onClose, onNavigate, returnFocusTo }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const dragOrigin = useRef(null)

  const item = items[index]
  const count = items.length

  const resetTransform = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
    setDragging(false)
    dragOrigin.current = null
  }, [])

  useEffect(() => {
    resetTransform()
  }, [index, resetTransform])

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
      if (document.fullscreenElement === dialogRef.current) {
        document.exitFullscreen?.().catch(() => {})
      }
      returnFocusTo?.focus?.({ preventScroll: true })
    }
  }, [returnFocusTo])

  useEffect(() => {
    function onFsChange() {
      setFullscreen(document.fullscreenElement === dialogRef.current)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const zoomIn = useCallback(() => {
    setZoom(z => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)))
  }, [])

  const zoomOut = useCallback(() => {
    setZoom(z => {
      const next = Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }, [])

  const toggleFullscreen = useCallback(async () => {
    const node = dialogRef.current
    if (!node) return
    if (document.fullscreenElement === node) {
      await document.exitFullscreen?.().catch(() => {})
    } else if (node.requestFullscreen) {
      await node.requestFullscreen().catch(() => {})
    }
  }, [])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (document.fullscreenElement === dialogRef.current) {
          document.exitFullscreen?.().catch(() => {})
        } else {
          onClose()
        }
        return
      }
      if (count > 1 && event.key === 'ArrowLeft') {
        event.preventDefault()
        onNavigate((index - 1 + count) % count)
      } else if (count > 1 && event.key === 'ArrowRight') {
        event.preventDefault()
        onNavigate((index + 1) % count)
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault()
        zoomIn()
      } else if (event.key === '-') {
        event.preventDefault()
        zoomOut()
      } else if (event.key === '0') {
        event.preventDefault()
        resetTransform()
      } else if (event.key === 'Tab') {
        const focusables = dialogRef.current?.querySelectorAll('button:not([disabled])')
        if (!focusables?.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [count, index, onClose, onNavigate, zoomIn, zoomOut, resetTransform])

  function onPointerDown(event) {
    if (zoom <= 1) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setDragging(true)
    dragOrigin.current = { x: event.clientX - pan.x, y: event.clientY - pan.y }
  }

  function onPointerMove(event) {
    if (!dragging || !dragOrigin.current) return
    const limit = 380 * (zoom - 1)
    const nx = Math.max(-limit, Math.min(limit, event.clientX - dragOrigin.current.x))
    const ny = Math.max(-limit, Math.min(limit, event.clientY - dragOrigin.current.y))
    setPan({ x: nx, y: ny })
  }

  function onPointerUp(event) {
    if (!dragging) return
    event.currentTarget.releasePointerCapture?.(event.pointerId)
    setDragging(false)
    dragOrigin.current = null
  }

  if (!item || typeof document === 'undefined') return null

  return createPortal(
    <div
      ref={dialogRef}
      className="mv-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={item.title || item.alt}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="mv-toolbar">
        <div className="mv-meta">
          {count > 1 && (
            <span className="mv-counter mono">
              {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
          )}
          <span className="mv-title">{item.title || item.caption || item.alt}</span>
        </div>

        <div className="mv-controls">
          <button
            type="button"
            className="mv-btn"
            onClick={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
          >
            <MagnifyingGlassMinus aria-hidden="true" weight="bold" />
          </button>
          <span className="mv-zoom mono" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="mv-btn"
            onClick={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
          >
            <MagnifyingGlassPlus aria-hidden="true" weight="bold" />
          </button>
          <button
            type="button"
            className="mv-btn"
            onClick={resetTransform}
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
            aria-label="Reset zoom"
          >
            <ArrowCounterClockwise aria-hidden="true" weight="bold" />
          </button>
          <button
            type="button"
            className="mv-btn"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            aria-pressed={fullscreen}
          >
            {fullscreen
              ? <ArrowsIn aria-hidden="true" weight="bold" />
              : <ArrowsOut aria-hidden="true" weight="bold" />}
          </button>
          <button
            ref={closeRef}
            type="button"
            className="mv-btn mv-btn--close"
            onClick={onClose}
            aria-label="Close viewer"
          >
            <X aria-hidden="true" weight="bold" />
          </button>
        </div>
      </div>

      <div
        className={`mv-stage${zoom > 1 ? ' is-zoomed' : ''}${dragging ? ' is-dragging' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {count > 1 && (
          <button
            type="button"
            className="mv-nav mv-nav--prev"
            onClick={() => onNavigate((index - 1 + count) % count)}
            aria-label="Previous artifact"
          >
            <CaretLeft aria-hidden="true" weight="bold" />
          </button>
        )}

        <div className={`mv-canvas${item.surface === 'light' ? ' mv-canvas--light' : ''}`}>
          <img
            src={item.src}
            alt={item.alt}
            width={item.width}
            height={item.height}
            draggable="false"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            }}
          />
        </div>

        {count > 1 && (
          <button
            type="button"
            className="mv-nav mv-nav--next"
            onClick={() => onNavigate((index + 1) % count)}
            aria-label="Next artifact"
          >
            <CaretRight aria-hidden="true" weight="bold" />
          </button>
        )}
      </div>

      {item.caption && (
        <p className="mv-caption">{item.caption}</p>
      )}
    </div>,
    document.body,
  )
}
