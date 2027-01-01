const RAD = Math.PI / 180
const MAX_DT = 0.05
const SUBSTEP = 1 / 120

// Damped spring calibrated to rizka.works release trajectory (~16% overshoot at ~220ms, ~880ms settle).
const CARD_K = 264
const CARD_C = 16.4
const ROT_K = 228
const ROT_C = 17.2

const STACK_CONFIG = [
  { rx: 17 / 214, ry: 14 / 305.7, deg: 7, follow: 0.84, rotFollow: 0.9, k: 215, c: 17.5 },
  { rx: -13 / 214, ry: 18 / 305.7, deg: -6, follow: 0.58, rotFollow: 0.68, k: 165, c: 15.8 },
]

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v
}

export function dragBounds(metrics) {
  const { width, height, length, slotLeft, viewportWidth, viewportHeight, mobile } = metrics
  const rightMargin = Math.max(24, viewportWidth - (slotLeft + width) - (mobile ? 8 : 16))
  const leftClearance = Math.max(40, slotLeft - (mobile ? 8 : 16))

  if (mobile) {
    // Keep mobile drag tightly tethered beside headline and clear of CTA buttons.
    const rxLeft = Math.min(72, Math.max(46, width * 0.5), leftClearance)
    const rxRight = Math.min(60, Math.max(20, rightMargin))
    const ryUp = Math.max(20, Math.min(42, length * 0.76))
    const ryDown = Math.max(58, Math.min(82, height * 0.38))
    return { rxLeft, rxRight, ryUp, ryDown, maxRot: 6.0 }
  }

  // Desktop elliptical tether: physically grounded near the right column without sweeping across headline/CTAs.
  const rxLeft = Math.min(205, Math.max(125, viewportWidth * 0.145), leftClearance)
  const rxRight = Math.min(185, Math.max(48, rightMargin))
  const ryUp = Math.max(44, Math.min(86, length * 0.58))
  const availableDown = Math.max(110, viewportHeight - (72 + length + height) - 48)
  const ryDown = Math.max(115, Math.min(176, availableDown))
  return { rxLeft, rxRight, ryUp, ryDown, maxRot: 13.0 }
}

// Map raw pointer offset into a smooth elliptical envelope with progressive boundary resistance.
export function constrainOffset(dx, dy, limits) {
  const rx = dx < 0 ? limits.rxLeft : limits.rxRight
  const ry = dy < 0 ? limits.ryUp : limits.ryDown
  const nx = dx / rx
  const ny = dy / ry
  const u = Math.hypot(nx, ny)
  if (u < 1e-6) return { x: 0, y: 0, tension: 0 }

  // Nearly 1:1 tracking inside 62% of reach, then smooth asymptotic resistance up to u = 1.0.
  const knee = 0.62
  const mappedU = u <= knee
    ? u
    : knee + (1 - knee) * Math.tanh((u - knee) / (1 - knee))
  const scale = mappedU / u
  return { x: dx * scale, y: dy * scale, tension: clamp(mappedU, 0, 1) }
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

  const dy = Math.max(20, endY - anchorY)
  // Restrained cubic Bezier control points keep believable ribbon tension from the fixed upper anchor.
  const c1x = anchorX + state.x * 0.1
  const c1y = anchorY + dy * 0.3
  const c2x = endX - sin * (dy * 0.18) - state.x * 0.1
  const c2y = endY - cos * (dy * 0.26)

  const midAngle = theta * 0.42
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

export function stepSpring(state, dt, dragging, maxRot = 13) {
  const clamped = Math.min(Math.max(dt, 0), MAX_DT)
  const steps = Math.max(1, Math.ceil(clamped / SUBSTEP))
  const h = clamped / steps

  for (let i = 0; i < steps; i++) {
    if (!dragging) {
      const ax = -CARD_K * state.x - CARD_C * state.vx
      const ay = -CARD_K * state.y - CARD_C * state.vy
      const targetR = clamp(state.x * 0.056 + state.vx * 0.0105, -maxRot, maxRot)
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
    Math.abs(state.x) > 0.12 || Math.abs(state.y) > 0.12 || Math.abs(state.r) > 0.05 ||
    Math.abs(state.vx) > 0.9 || Math.abs(state.vy) > 0.9 || Math.abs(state.vr) > 0.45
  ) return false
  for (const layer of state.stacks) {
    if (
      Math.abs(layer.x) > 0.12 || Math.abs(layer.y) > 0.12 || Math.abs(layer.r) > 0.05 ||
      Math.abs(layer.vx) > 0.9 || Math.abs(layer.vy) > 0.9 || Math.abs(layer.vr) > 0.45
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

    stepSpring(state, dt, Boolean(grab), limits?.maxRot ?? 13)
    applyTransforms()

    const moving = Boolean(grab) || !isSettled(state)
    if (grab) card.dataset.active = 'true'
    else if (!moving) delete card.dataset.active

    if (moving || hoverLift !== targetLift) {
      rafId = requestAnimationFrame(tick)
    } else {
      zeroState(state)
      applyTransforms()
      lastTime = 0
    }
  }

  // Triggered once by Hero entrance so the card drops naturally while keeping the upper strap pinned at y=0.
  function playEntrance(animate = true) {
    delete root.dataset.waiting
    if (!animate || !active || grab) return
    if (!metrics) measure()
    const dropY = metrics.mobile
      ? -Math.max(36, Math.min(54, metrics.length * 0.92))
      : -Math.max(116, Math.min(146, metrics.length * 0.96))
    const dropVy = metrics.mobile ? 360 : 540
    const dropRot = metrics.mobile ? -6.0 : -9.5
    state.x = 0
    state.y = dropY
    state.r = dropRot
    state.vx = 0
    state.vy = dropVy
    state.vr = metrics.mobile ? 10 : 15
    for (let i = 0; i < state.stacks.length; i++) {
      const lag = i === 0 ? 0.88 : 0.72
      state.stacks[i].x = 0
      state.stacks[i].y = dropY * lag
      state.stacks[i].r = dropRot * lag
      state.stacks[i].vx = 0
      state.stacks[i].vy = dropVy * lag
      state.stacks[i].vr = 0
    }
    applyTransforms()
    startLoop()
  }

  function onPointerDown(event) {
    if (!active || grab || !event.isPrimary) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    delete root.dataset.waiting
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
    const { x: nextX, y: nextY } = constrainOffset(rawX, rawY, limits)

    const instVx = clamp((nextX - grab.lastX) / dt, -1400, 1400)
    const instVy = clamp((nextY - grab.lastY) / dt, -1200, 1200)
    state.vx = state.vx * 0.55 + instVx * 0.45
    state.vy = state.vy * 0.55 + instVy * 0.45
    state.x = nextX
    state.y = nextY

    // Restrained directional tilt scaled to desktop vs mobile reference limits.
    const maxRot = limits.maxRot
    const rotSlope = metrics.mobile ? 0.056 : 0.062
    const lever = grab.localX * 0.012 * (nextY - grab.startY) + grab.localY * 0.012 * (nextX - grab.startX)
    const targetRot = clamp(nextX * rotSlope + state.vx * 0.002 + lever, -maxRot, maxRot)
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
      state.vx = clamp(state.vx * 0.28, -560, 560)
      state.vy = clamp(state.vy * 0.28, -480, 480)
      state.vr = clamp(state.vr * 0.22, -75, 75)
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
      delete root.dataset.waiting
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

  let safetyTimer = 0
  if (document.documentElement.classList.contains('page-boot') && active) {
    root.dataset.waiting = 'true'
    safetyTimer = window.setTimeout(() => delete root.dataset.waiting, 1850)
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

  function dispose() {
    clearTimeout(safetyTimer)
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
    delete root.dataset.waiting
    delete card.dataset.active
    card.style.removeProperty('transform')
    stackOne.style.removeProperty('transform')
    stackTwo.style.removeProperty('transform')
  }

  return { dispose, playEntrance }
}
