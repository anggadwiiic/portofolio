import test from 'node:test'
import assert from 'node:assert/strict'
import {
  constrainOffset,
  createSpringState,
  dragBounds,
  isSettled,
  stepSpring,
  strapPaths,
  zeroState,
} from '../src/components/lanyard/motion.js'

for (const [label, metrics] of [
  ['mobile 320', { width: 110, height: 172, length: 44, band: 16, slotLeft: 194, viewportWidth: 320, viewportHeight: 640, mobile: true }],
  ['mobile 390', { width: 134, height: 210, length: 53, band: 16, slotLeft: 238, viewportWidth: 390, viewportHeight: 844, mobile: true }],
  ['tablet 768', { width: 176, height: 252, length: 108, band: 18, slotLeft: 536, viewportWidth: 768, viewportHeight: 1024, mobile: true }],
  ['desktop 1024', { width: 214, height: 306, length: 125, band: 22, slotLeft: 760, viewportWidth: 1024, viewportHeight: 768, mobile: false }],
  ['desktop 1440', { width: 214, height: 306, length: 150, band: 22, slotLeft: 1046, viewportWidth: 1440, viewportHeight: 900, mobile: false }],
]) {
  test('elliptical drag bounds stay tightly tethered at ' + label, () => {
    const limits = dragBounds(metrics)
    assert.ok(limits.rxLeft > 0 && limits.rxRight > 0)
    assert.ok(limits.ryUp > 0 && limits.ryDown > 0)
    assert.ok(limits.ryUp < metrics.length)
    if (metrics.mobile) {
      assert.ok(limits.rxLeft <= 72 && limits.ryDown <= 82 && limits.maxRot <= 6.5)
    } else {
      assert.ok(limits.rxLeft <= 205 && limits.ryDown <= 176 && limits.maxRot <= 13)
    }

    // Extreme diagonal pull must stay strictly inside the elliptical envelope (never rectangular corner).
    const extreme = constrainOffset(-600, 500, limits)
    const ellipseNorm = Math.hypot(extreme.x / limits.rxLeft, extreme.y / limits.ryDown)
    assert.ok(ellipseNorm <= 1.0001, `expected inside ellipse, got ${ellipseNorm}`)
    assert.ok(Math.abs(extreme.x) < limits.rxLeft * 0.92 && Math.abs(extreme.y) < limits.ryDown * 0.92)
  })
}

test('progressive resistance tracks near 1:1 at small pulls and decelerates smoothly near edge', () => {
  const limits = dragBounds({ width: 214, height: 306, length: 150, band: 22, slotLeft: 1046, viewportWidth: 1440, viewportHeight: 900, mobile: false })
  const small = constrainOffset(-60, 0, limits)
  assert.ok(Math.abs(small.x - (-60)) < 0.01)

  const mid = constrainOffset(-180, 0, limits)
  const far = constrainOffset(-480, 0, limits)
  assert.ok(Math.abs(mid.x) < 180, 'progressive resistance should apply before hard cap')
  assert.ok(Math.abs(far.x) > Math.abs(mid.x) && Math.abs(far.x) <= limits.rxLeft)
})

test('strapPaths starts at fixed top anchor and stays attached to card under displacement and hover', () => {
  const metrics = { width: 214, height: 306, length: 150, band: 22 }
  const rest = strapPaths(metrics, createSpringState(), 0)
  assert.match(rest.left, /^M 96\.00 0\.00 C /)
  assert.match(rest.right, /^M 118\.00 0\.00 C /)
  assert.ok(rest.body.startsWith(rest.left) && rest.body.endsWith('Z'))

  const pulled = strapPaths(metrics, { x: -160, y: 80, r: -9.8 }, 0)
  assert.match(pulled.left, /^M 96\.00 0\.00 C /)
  assert.match(pulled.right, /^M 118\.00 0\.00 C /)
  assert.notEqual(pulled.body, rest.body)

  const hovered = strapPaths(metrics, createSpringState(), 8.8)
  assert.notEqual(hovered.left, rest.left)
})

test('spring matches reference overshoot (~15-18%) and settles within ~0.85-1.1s', () => {
  const state = createSpringState()
  state.x = 180
  state.y = 60
  state.r = 10.5
  let minX = 180
  let settledAt = -1

  for (let frame = 1; frame <= 120; frame++) {
    stepSpring(state, 1 / 60, false, 13)
    if (state.x < minX) minX = state.x
    if (settledAt < 0 && isSettled(state)) settledAt = frame / 60
  }

  const overshootRatio = Math.abs(minX) / 180
  assert.ok(overshootRatio >= 0.12 && overshootRatio <= 0.22, `expected ~16% overshoot, got ${(overshootRatio * 100).toFixed(1)}%`)
  assert.ok(settledAt >= 0.65 && settledAt <= 1.2, `expected settle ~0.85-1.05s, got ${settledAt}s`)
  zeroState(state)
  assert.equal(state.x, 0)
  assert.equal(state.stacks[0].x, 0)
  assert.equal(state.stacks[1].r, 0)
})

test('spring integration is frame-rate independent between 60Hz and 120Hz', () => {
  const a = createSpringState()
  const b = createSpringState()
  a.x = b.x = -160
  a.y = b.y = 70
  a.r = b.r = -9.5
  for (let i = 0; i < 30; i++) stepSpring(a, 1 / 60, false, 13)
  for (let i = 0; i < 60; i++) stepSpring(b, 1 / 120, false, 13)
  assert.ok(Math.abs(a.x - b.x) < 0.08)
  assert.ok(Math.abs(a.y - b.y) < 0.08)
  assert.ok(Math.abs(a.r - b.r) < 0.08)
})
