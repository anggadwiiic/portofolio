import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'
import { filterProjects } from '../../lib/projects.js'
import { Container } from '../layout/Controls.jsx'

function useGalleryMotion(grid, filter) {
  const previous = useRef(null)
  const observer = useRef(null)

  useEffect(() => {
    const list = grid.current
    const heading = list.previousElementSibling
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    function finish() {
      observer.current?.disconnect()
      for (const node of [heading, ...list.children]) {
        delete node.dataset.entering
        node.getAnimations().forEach(animation => animation.cancel())
      }
    }
    if (!reduced.matches && !location.hash && window.scrollY === 0 &&
        performance.getEntriesByType('navigation')[0]?.type !== 'back_forward' &&
        'IntersectionObserver' in window) {
      observer.current = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.intersectionRatio < .12) continue
          delete entry.target.dataset.entering
          observer.current.unobserve(entry.target)
        }
      }, { threshold: .12 })
      for (const node of [heading, ...list.children]) {
        node.dataset.entering = ''
        observer.current.observe(node)
      }
    }
    reduced.addEventListener('change', finish)
    window.addEventListener('pagehide', finish)
    return () => {
      finish()
      reduced.removeEventListener('change', finish)
      window.removeEventListener('pagehide', finish)
    }
  }, [grid])

  useLayoutEffect(() => {
    const positions = previous.current
    previous.current = null
    if (!positions || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (const item of grid.current.children) {
      const start = positions.get(item)
      const end = item.getBoundingClientRect()
      // Limit travel across rows so moving cards never sweep over the whole grid.
      const dx = start ? Math.max(-24, Math.min(24, start.x - end.x)) : 0
      const dy = start ? Math.max(-22, Math.min(22, start.y - end.y)) : 16
      item.animate([
        { transform: `translate(${dx}px, ${dy}px)`, opacity: start ? .78 : 0 },
        { transform: 'none', opacity: 1 },
      ], { duration: 640, easing: 'cubic-bezier(.22,.82,.24,1)' })
    }
  }, [filter, grid])

  return () => {
    observer.current?.disconnect()
    delete grid.current.previousElementSibling.dataset.entering
    const positions = new Map()
    for (const item of grid.current.children) {
      positions.set(item, item.getBoundingClientRect())
      delete item.dataset.entering
      item.getAnimations().forEach(animation => animation.cancel())
    }
    previous.current = positions
  }
}

function ProjectCard({ project, label, onClick }) {
  const { slug, href, name, image, coverLabel, role, year, card } = project
  return (
    <li>
      <a className="project-card" href={href} data-project={slug} onClick={onClick}
        aria-label={label.replace('{project}', name)} aria-describedby={slug + '-details'}>
        <div className="project-media">
          {image && <img {...image} loading="lazy" decoding="async" />}
          <span className="media-note mono">{coverLabel}</span>
          <span className="media-action" aria-hidden="true"><ArrowUpRight weight="bold" /></span>
        </div>
        <div className="project-copy" id={slug + '-details'}>
          <div className="project-meta mono"><span>{role}</span><span>{year}</span></div>
          <h3>{name}</h3>
          <p>{card}</p>
        </div>
      </a>
    </li>
  )
}

export default function SelectedWork({ page }) {
  const { links, filters, label, workIntro, layout: { accessibility, home } } = page
  const [ready, setReady] = useState(false)
  const [filter, setFilter] = useState('all')
  const grid = useRef(null)
  const captureLayout = useGalleryMotion(grid, filter)
  const pending = useRef(null)
  const storageKey = 'work:' + home
  const projects = filterProjects(links, filter)
  const count = projects.length === 1 ? accessibility.projectCountOne : accessibility.projectCountOther

  function remember(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const slug = event.currentTarget.dataset.project
    const work = { filter, slug, keyboard: event.detail === 0 }
    history.replaceState({ ...history.state, work }, '')
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(work))
    } catch {
      // History traversal still works when storage is disabled.
    }
  }

  useEffect(() => {
    setReady(true)
    const traversal = performance.getEntriesByType('navigation')[0]?.type === 'back_forward'
    let saved
    function consume() {
      try {
        const stored = sessionStorage.getItem(storageKey)
        sessionStorage.removeItem(storageKey)
        return JSON.parse(stored)
      } catch {
        return null
      }
    }
    // A history traversal can be followed by Forward to the same case.
    const previous = traversal ? null : consume()
    if (traversal) saved = history.state?.work
    else if (location.hash === '#work' && previous) {
      const source = links.find(item => item.slug === previous.slug)
      if (source && document.referrer === new URL(source.href, location.origin).href) saved = previous
    }
    if (saved && Object.hasOwn(filters, saved.filter) &&
        filterProjects(links, saved.filter).some(item => item.slug === saved.slug)) {
      pending.current = { ...saved, traversal }
      if (!traversal) history.replaceState({ ...history.state, work: saved }, '')
      setFilter(saved.filter)
    }
  }, [links, filters, storageKey])

  useLayoutEffect(() => {
    if (!ready || !pending.current) return
    const { slug, keyboard, traversal } = pending.current
    pending.current = null
    const link = grid.current.querySelector('[data-project="' + slug + '"]')
    if (!link) return
    if (!traversal) link.scrollIntoView({ block: 'center', behavior: 'instant' })
    if (keyboard) link.focus({ preventScroll: true })
  }, [ready, filter])

  return (
    <section id="work" className="section selected-work" tabIndex={-1} aria-labelledby="work-title">
      <Container>
        <div className="work-top">
          <div>
            <span className="section-label mono" aria-hidden="true">{label}</span>
            <h2 id="work-title" className="work-title">{label}</h2>
          </div>
          <div className="work-side">
            <p>{workIntro}</p>
            <div className="filter-row" role="group" aria-label={accessibility.filterGroup} hidden={!ready}>
              {Object.entries(filters).map(([key, text]) => filterProjects(links, key).length > 0 && (
                <button key={key} type="button" className="mono" aria-pressed={filter === key}
                  onClick={() => {
                    if (filter === key) return
                    captureLayout()
                    setFilter(key)
                  }}><span>{text}</span></button>
              ))}
            </div>
            <span className="sr-only" role="status" aria-atomic="true">{count.replace('{count}', projects.length)}</span>
          </div>
        </div>
        <ul className="projects-grid" ref={grid}>
          {projects.map(project => <ProjectCard key={project.slug} project={project}
            label={accessibility.projectLink} onClick={remember} />)}
        </ul>
      </Container>
    </section>
  )
}
