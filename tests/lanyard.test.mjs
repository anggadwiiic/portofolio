import test from 'node:test'
import assert from 'node:assert/strict'
import {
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
  ['desktop 1440', { width: 214, height: 306, length: 160, band: 22, slotLeft: 1110, viewportWidth: 1440, viewportHeight: 900, mobile: false }],
]) {
  test('drag bounds stay positive and allow drag around rest at ' + label, () => {
    const limits = dragBounds(metrics)
    assert.ok(limits.minX < 0 && limits.maxX > 0)
    assert.ok(limits.minY < 0 && limits.maxY > 0)
    assert.ok(Math.abs(limits.minY) < metrics.length)
  })
}

test('strapPaths starts at top anchor and stays attached to card under displacement and hover', () => {
  const metrics = { width: 214, height: 306, length: 160, band: 22 }
  const rest = strapPaths(metrics, createSpringState(), 0)
  assert.match(rest.left, /^M 96\.00 0\.00 C /)
  assert.match(rest.right, /^M 118\.00 0\.00 C /)
  assert.ok(rest.body.startsWith(rest.left) && rest.body.endsWith('Z'))

  const pulled = strapPaths(metrics, { x: 120, y: 60, r: 7.8 }, 0)
  assert.match(pulled.left, /^M 96\.00 0\.00 C /)
  assert.match(pulled.right, /^M 118\.00 0\.00 C /)
  assert.notEqual(pulled.body, rest.body)

  const hovered = strapPaths(metrics, createSpringState(), 5)
  assert.notEqual(hovered.left, rest.left)
})

test('spring converges smoothly to rest with gentle overshoot within ~1.2s', () => {
  const state = createSpringState()
  state.x = 120
  state.y = 60
  state.r = 7.8
  let minX = 120
  let settledAt = -1

  for (let frame = 1; frame <= 150; frame++) {
    stepSpring(state, 1 / 60, false)
    if (state.x < minX) minX = state.x
    if (settledAt < 0 && isSettled(state)) settledAt = frame / 60
  }

  assert.ok(minX < -5 && minX > -40, `expected gentle overshoot, got ${minX}`)
  assert.ok(settledAt > 0.5 && settledAt <= 1.6, `expected settle around ~1s, got ${settledAt}s`)
  zeroState(state)
  assert.equal(state.x, 0)
  assert.equal(state.stacks[0].x, 0)
  assert.equal(state.stacks[1].r, 0)
})

test('spring integration is frame-rate independent between 60Hz and 120Hz', () => {
  const a = createSpringState()
  const b = createSpringState()
  a.x = b.x = -110
  a.y = b.y = 50
  a.r = b.r = -7
  for (let i = 0; i < 30; i++) stepSpring(a, 1 / 60, false)
  for (let i = 0; i < 60; i++) stepSpring(b, 1 / 120, false)
  assert.ok(Math.abs(a.x - b.x) < 0.05)
  assert.ok(Math.abs(a.y - b.y) < 0.05)
  assert.ok(Math.abs(a.r - b.r) < 0.05)
})
