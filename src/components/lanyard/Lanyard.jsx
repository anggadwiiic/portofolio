import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import StaticPass from '../home/StaticPass.jsx'

const Scene = lazy(() => import('./Scene.jsx'))

function supportsWebGL() {
  const probe = document.createElement('canvas')
  const gl = probe.getContext('webgl2', { powerPreference: 'low-power' })
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return Boolean(gl)
}

class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.fail() }
  render() { return this.state.failed ? null : this.props.children }
}

function measure(slot) {
  const art = slot.querySelector('.pass-art')
  const ribbon = slot.querySelector('.pass-ribbon')
  const { x, width } = slot.getBoundingClientRect()
  const center = x + width / 2
  const mobile = matchMedia('(max-width: 860px)').matches
  const right = Math.min(document.documentElement.clientWidth - center - 4, 300)
  const left = mobile ? right : Math.min(width / 2, right)
  return {
    art, mobile, left, right, width: parseFloat(getComputedStyle(art).width),
    height: parseFloat(getComputedStyle(art).height),
    length: ribbon.getBoundingClientRect().height,
    band: ribbon.offsetWidth,
  }
}

export default function Lanyard(props) {
  const slot = useRef(null)
  const [mode, setMode] = useState('loading')
  const [size, setSize] = useState(null)
  const [visible, setVisible] = useState(false)
  const [visited, setVisited] = useState(false)
  const [ready, setReady] = useState(false)
  const fail = () => setMode('failed')

  useEffect(() => {
    const node = slot.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const preference = () => setMode(motion.matches ? 'paused' : 'active')
    let seen = false
    const visibility = () => {
      setVisible(seen && !document.hidden)
      if (seen && !document.hidden) setVisited(true)
    }
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      visibility()
    })
    observer.observe(node.querySelector('.static-pass'))
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', preference)
    preference()
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', preference)
    }
  }, [])

  useEffect(() => {
    if (!visited || mode !== 'active') {
      setReady(false)
      setSize(null)
      return
    }
    const node = slot.current
    let previous
    let cancelled = false
    const resize = new ResizeObserver(() => {
      const next = measure(node)
      if (previous && Object.keys(next).every(key => next[key] === previous[key])) return
      previous = next
      setReady(false)
      setSize(next)
    })
    const timer = setTimeout(async () => {
      try {
        const [sans, mono] = await Promise.all([
          document.fonts.load('600 20px "DM Sans Variable"', node.querySelector('.pass-name').textContent),
          document.fonts.load('500 10px "DM Mono"', node.querySelector('.pass-label').textContent),
          node.querySelector('img').decode(),
        ])
        if (cancelled) return
        if (!sans.length || !mono.length || !supportsWebGL()) return fail()
        resize.observe(node)
        resize.observe(node.querySelector('.static-pass'))
        resize.observe(document.documentElement)
      } catch {
        if (!cancelled) fail()
      }
    }, Math.max(0, 1900 - performance.now()))
    return () => {
      cancelled = true
      clearTimeout(timer)
      resize.disconnect()
    }
  }, [mode, visited])

  const active = mode === 'active'
  return (
    <div className="lanyard-slot" ref={slot} data-live={active && ready}>
      <StaticPass {...props}>
        {(mode === 'paused' || (active && ready)) && (
          <button type="button" className="pass-motion mono"
            onClick={() => setMode(active ? 'paused' : 'active')}>
            {active ? props.pass.pause : props.pass.enable}
          </button>
        )}
      </StaticPass>
      {active && size && (visible || ready) && (
        <SceneBoundary fail={fail}>
          <Suspense fallback={null}>
            <Scene size={size} visible={visible} artwork={props} fail={fail} onReady={() => setReady(true)} />
          </Suspense>
        </SceneBoundary>
      )}
    </div>
  )
}
