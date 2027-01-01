const RAD = Math.PI / 180
const MAX_DT = 0.05
const SUBSTEP = 1 / 120

// Damped spring tuned empirically against rizka.works (~15-16% overshoot, ~0.95-1.05s settle).
const CARD_K = 148
const CARD_C = 12.6
const ROT_K = 172
const ROT_C = 15.0

const STACK_CONFIG = [
  { rx: 17 / 214, ry: 14 / 305.7, deg: 7, follow: 0.82, rotFollow: 0.9, k: 112, c: 12.8 },
  { rx: -13 / 214, ry: 18 / 305.7, deg: -6, follow: 0.56, rotFollow: 0.68, k: 84, c: 11.6 },
]

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v
}

function softLimit(v, min, max, knee = 36) {
  if (v < min) {
    const over = min - v
    return min - knee * (1 - Math.exp(-over / knee))
  }
  if (v > max) {
    const over = v - max
    return max + knee * (1 - Math.exp(-over / knee))
  }
  return v
}

export function dragBounds(metrics) {
  const { width, height, length, slotLeft, viewportWidth, viewportHeight, mobile } = metrics
  const centerX = slotLeft + width / 2
  const padX = mobile ? 10 : 18
  const maxLeft = Math.max(40, Math.min(mobile ? viewportWidth * 0.48 : 340, centerX - width / 2 - padX))
  const maxRight = Math.max(24, Math.min(mobile ? 110 : 220, viewportWidth - centerX - width / 2 - padX))
  const maxUp = Math.max(16, Math.min(length - 16, mobile ? 44 : 110))
  const maxDown = Math.max(60, Math.min(mobile ? 140 : 210, viewportHeight - (72 + length + height) + 60))
  return { minX: -maxLeft, maxX: maxRight, minY: -maxUp, maxY: maxDown }
}

export function strapPaths(metrics, state, hoverLift = 0) {
  const { width, height, length, band } = metrics
  const halfW = band / 2
  const anchorX = width / 2
  const anchorY = 0
  const theta = state.r * RAD
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)

  // Card center in .static-pass local coordinates, plus active displacement.
  const cx = width / 2 + state.x
  const cy = length + height / 2 + state.y - hoverLift

  // Attach flush at the card top border (1px seam overlap) so nothing bleeds through translucent acrylic.
  const tuck = 1
  const topDist = height / 2 - tuck
  const endX = cx + topDist * sin
  const endY = Math.max(anchorY + 8, cy - topDist * cos)

  const dy = Math.max(24, endY - anchorY)
  const c1x = anchorX + state.x * 0.08
  const c1y = anchorY + dy * 0.34
  const c2x = endX - sin * (dy * 0.24) - state.x * 0.14
  const c2y = endY - cos * (dy * 0.32)

  // Perpendicular offsets keep ribbon width consistent along the curve.
  const midAngle = theta * 0.45
  const mCos = Math.cos(midAngle)
  const mSin = Math.sin(midAngle)

  const p0lx = anchorX - halfW
  const p0rx = anchorX + halfW
  const c1lx = c1x - halfW
  const c1rx = c1x + halfW
  const c2lx = c2x - halfW * mCos
  const c2ly = c2y - halfW * mSin
  const c2rx = c2x + halfW * mCos
  const c2ry = c2y + halfW * mSin
  const p3lx = endX - halfW * cos
  const p3ly = endY - halfW * sin
  const p3rx = endX + halfW * cos
  const p3ry = endY + halfW * sin

  const n = v => v.toFixed(2)
  const left = `M ${n(p0lx)} ${n(anchorY)} C ${n(c1lx)} ${n(c1y)}, ${n(c2lx)} ${n(c2ly)}, ${n(p3lx)} ${n(p3ly)}`
  const right = `M ${n(p0rx)} ${n(anchorY)} C ${n(c1rx)} ${n(c1y)}, ${n(c2rx)} ${n(c2ry)}, ${n(p3rx)} ${n(p3ry)}`
  const body =
    `${left} L ${n(p3rx)} ${n(p3ry)} ` +
    `C ${n(c2rx)} ${n(c2ry)}, ${n(c1rx)} ${n(c1y)}, ${n(p0rx)} ${n(anchorY)} Z`

  return { body, left, right }
}

export function createSpringState() {
  return {
    x: 0, y: 0, r: 0,
    vx: 0, vy: 0, vr: 0,
    stacks: STACK_CONFIG.map(() => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 })),
  }
}

export function stepSpring(state, dt, dragging) {
  const clamped = Math.min(Math.max(dt, 0), MAX_DT)
  const steps = Math.max(1, Math.ceil(clamped / SUBSTEP))
  const h = clamped / steps

  for (let i = 0; i < steps; i++) {
    if (!dragging) {
      const ax = -CARD_K * state.x - CARD_C * state.vx
      const ay = -CARD_K * state.y - CARD_C * state.vy
      const targetR = clamp(state.x * 0.055 + state.vx * 0.008, -16, 16)
      const ar = ROT_K * (targetR - state.r) - ROT_C * state.vr
      state.vx += ax * h
      state.vy += ay * h
      state.vr += ar * h
      state.x += state.vx * h
      state.y += state.vy * h
      state.r += state.vr * h
    }

    for (let s = 0; s < STACK_CONFIG.length; s++) {
      const cfg = STACK_CONFIG[s]
      const layer = state.stacks[s]
      const tx = state.x * cfg.follow
      const ty = state.y * cfg.follow
      const tr = state.r * cfg.rotFollow
      const sax = cfg.k * (tx - layer.x) - cfg.c * layer.vx
      const say = cfg.k * (ty - layer.y) - cfg.c * layer.vy
      const sar = cfg.k * (tr - layer.r) - cfg.c * layer.vr
      layer.vx += sax * h
      layer.vy += say * h
      layer.vr += sar * h
      layer.x += layer.vx * h
      layer.y += layer.vy * h
      layer.r += layer.vr * h
    }
  }
}

export function isSettled(state) {
  if (
    Math.abs(state.x) > 0.08 || Math.abs(state.y) > 0.08 || Math.abs(state.r) > 0.03 ||
    Math.abs(state.vx) > 0.6 || Math.abs(state.vy) > 0.6 || Math.abs(state.vr) > 0.3
  ) return false
  for (const layer of state.stacks) {
    if (
      Math.abs(layer.x) > 0.08 || Math.abs(layer.y) > 0.08 || Math.abs(layer.r) > 0.03 ||
      Math.abs(layer.vx) > 0.6 || Math.abs(layer.vy) > 0.6 || Math.abs(layer.vr) > 0.3
    ) return false
  }
  return true
}

export function zeroState(state) {
  state.x = state.y = state.r = state.vx = state.vy = state.vr = 0
  for (const layer of state.stacks) {
    layer.x = layer.y = layer.r = layer.vx = layer.vy = layer.vr = 0
  }
}

export function mountLanyard(elements, reducedMotion) {
  const { root, card, stackOne, stackTwo, strapSvg, strapBody, strapLeft, strapRight } = elements
  const state = createSpringState()
  let metrics = null
  let limits = null
  let grab = null
  let rafId = 0
  let lastTime = 0
  let hovered = false
  let hoverLift = 0
  let active = !reducedMotion.matches

  function measure() {
    const rootStyle = getComputedStyle(root)
    const width = card.offsetWidth || parseFloat(rootStyle.getPropertyValue('--pass-width')) || 214
    const height = card.offsetHeight || width / 0.7
    const length = card.parentElement?.offsetTop || parseFloat(rootStyle.getPropertyValue('--ribbon-length')) || 150
    const band = parseFloat(rootStyle.getPropertyValue('--ribbon-width')) || 22
    const rect = root.getBoundingClientRect()
    metrics = {
      width, height, length, band,
      slotLeft: rect.left,
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: window.innerHeight,
      mobile: window.matchMedia('(width <= 860px)').matches,
    }
    limits = dragBounds(metrics)
    strapSvg.setAttribute('viewBox', `0 0 ${width.toFixed(2)} ${(length + height).toFixed(2)}`)
    strapSvg.style.width = `${width}px`
    strapSvg.style.height = `${length + height}px`
  }

  function applyTransforms() {
    if (!metrics) return
    card.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) rotate(${state.r.toFixed(2)}deg)`
    const [s1, s2] = state.stacks
    const [c1, c2] = STACK_CONFIG
    const x1 = c1.rx * metrics.width + s1.x
    const y1 = c1.ry * metrics.height + s1.y
    const r1 = c1.deg + s1.r
    const x2 = c2.rx * metrics.width + s2.x
    const y2 = c2.ry * metrics.height + s2.y
    const r2 = c2.deg + s2.r
    stackOne.style.transform = `translate3d(${x1.toFixed(2)}px, ${y1.toFixed(2)}px, 0) rotate(${r1.toFixed(2)}deg)`
    stackTwo.style.transform = `translate3d(${x2.toFixed(2)}px, ${y2.toFixed(2)}px, 0) rotate(${r2.toFixed(2)}deg)`

    const paths = strapPaths(metrics, state, hoverLift)
    strapBody.setAttribute('d', paths.body)
    strapLeft.setAttribute('d', paths.left)
    strapRight.setAttribute('d', paths.right)
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    lastTime = 0
  }

  function startLoop() {
    if (rafId || !active) return
    lastTime = performance.now()
    rafId = requestAnimationFrame(tick)
  }

  function tick(now) {
    rafId = 0
    const dt = (now - lastTime) / 1000
    lastTime = now

    const targetLift = hovered && !grab ? 5 + metrics.height * 0.0125 : 0
    hoverLift += (targetLift - hoverLift) * Math.min(1, dt * 12)
    if (Math.abs(targetLift - hoverLift) < 0.05) hoverLift = targetLift

    stepSpring(state, dt, Boolean(grab))
    applyTransforms()

    const moving = Boolean(grab) || !isSettled(state)
    if (moving) card.dataset.active = 'true'
    else delete card.dataset.active

    if (moving || hoverLift !== targetLift) {
      rafId = requestAnimationFrame(tick)
    } else {
      zeroState(state)
      applyTransforms()
      lastTime = 0
    }
  }

  function onPointerDown(event) {
    if (!active || grab || !event.isPrimary) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (!metrics) measure()
    const rect = card.getBoundingClientRect()
    const localX = clamp((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1)
    const localY = clamp((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2), -1, 1)
    grab = {
      id: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: state.x,
      startY: state.y,
      lastX: state.x,
      lastY: state.y,
      lastT: performance.now(),
      localX,
      localY,
    }
    state.vx = 0
    state.vy = 0
    state.vr = 0
    card.dataset.dragging = 'true'
    card.dataset.active = 'true'
    if (card.setPointerCapture) {
      try { card.setPointerCapture(event.pointerId) } catch {}
    }
    startLoop()
  }

  function onPointerMove(event) {
    if (!grab || event.pointerId !== grab.id) return
    if (event.pointerType === 'mouse' && event.buttons === 0) return endGrab(false)
    const now = performance.now()
    const dt = Math.max(0.008, (now - grab.lastT) / 1000)
    const rawX = grab.startX + (event.clientX - grab.startClientX)
    const rawY = grab.startY + (event.clientY - grab.startClientY)
    const nextX = softLimit(rawX, limits.minX, limits.maxX, 34)
    const kneeY = rawY < limits.minY ? Math.min(24, Math.max(8, metrics.length * 0.25)) : 28
    const nextY = softLimit(rawY, limits.minY, limits.maxY, kneeY)

    const instVx = clamp((nextX - grab.lastX) / dt, -1400, 1400)
    const instVy = clamp((nextY - grab.lastY) / dt, -1200, 1200)
    state.vx = state.vx * 0.55 + instVx * 0.45
    state.vy = state.vy * 0.55 + instVy * 0.45
    state.x = nextX
    state.y = nextY

    // Restrained directional tilt matching reference (~7-8 deg on 120px pull).
    const lever = grab.localX * 0.015 * (nextY - grab.startY) + grab.localY * 0.015 * (nextX - grab.startX)
    const targetRot = clamp(nextX * 0.06 + state.vx * 0.0022 + lever, -15, 15)
    state.vr = (targetRot - state.r) / dt
    state.r = targetRot

    grab.lastX = nextX
    grab.lastY = nextY
    grab.lastT = now
  }

  function endGrab(withMomentum) {
    if (!grab) return
    const id = grab.id
    grab = null
    delete card.dataset.dragging
    if (card.hasPointerCapture?.(id)) {
      try { card.releasePointerCapture(id) } catch {}
    }
    if (withMomentum) {
      state.vx = clamp(state.vx * 0.35, -700, 700)
      state.vy = clamp(state.vy * 0.35, -600, 600)
      state.vr = clamp(state.vr * 0.25, -90, 90)
    } else {
      state.vx = 0
      state.vy = 0
      state.vr = 0
    }
    startLoop()
  }

  const onPointerUp = e => { if (grab && e.pointerId === grab.id) endGrab(true) }
  const onPointerCancel = e => { if (grab && e.pointerId === grab.id) endGrab(false) }
  const onWindowBlur = () => endGrab(false)
  const onPointerEnter = e => {
    if (!active || e.pointerType !== 'mouse') return
    hovered = true
    startLoop()
  }
  const onPointerLeave = () => {
    if (!hovered) return
    hovered = false
    startLoop()
  }

  function onMotionChange() {
    active = !reducedMotion.matches
    if (!active) {
      endGrab(false)
      hovered = false
      hoverLift = 0
      delete card.dataset.active
      stopLoop()
      zeroState(state)
      applyTransforms()
    }
  }

  function onResize() {
    measure()
    if (grab) endGrab(false)
    if (!rafId) applyTransforms()
  }

  measure()
  applyTransforms()

  const resizeObserver = new ResizeObserver(onResize)
  resizeObserver.observe(root)
  resizeObserver.observe(document.documentElement)

  card.addEventListener('pointerdown', onPointerDown)
  card.addEventListener('pointermove', onPointerMove)
  card.addEventListener('pointerup', onPointerUp)
  card.addEventListener('pointercancel', onPointerCancel)
  card.addEventListener('lostpointercapture', onPointerCancel)
  card.addEventListener('pointerenter', onPointerEnter)
  card.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('blur', onWindowBlur)
  window.addEventListener('pagehide', onWindowBlur)
  window.addEventListener('orientationchange', onResize)
  reducedMotion.addEventListener('change', onMotionChange)

  return () => {
    endGrab(false)
    stopLoop()
    resizeObserver.disconnect()
    card.removeEventListener('pointerdown', onPointerDown)
    card.removeEventListener('pointermove', onPointerMove)
    card.removeEventListener('pointerup', onPointerUp)
    card.removeEventListener('pointercancel', onPointerCancel)
    card.removeEventListener('lostpointercapture', onPointerCancel)
    card.removeEventListener('pointerenter', onPointerEnter)
    card.removeEventListener('pointerleave', onPointerLeave)
    window.removeEventListener('blur', onWindowBlur)
    window.removeEventListener('pagehide', onWindowBlur)
    window.removeEventListener('orientationchange', onResize)
    reducedMotion.removeEventListener('change', onMotionChange)
    delete card.dataset.active
    card.style.removeProperty('transform')
    stackOne.style.removeProperty('transform')
    stackTwo.style.removeProperty('transform')
  }
}
