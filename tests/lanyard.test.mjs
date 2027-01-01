import test from 'node:test'
import assert from 'node:assert/strict'
import { bounds } from '../src/components/lanyard/motion.js'

for (const [viewport, width, length, left, right] of [
  [320, 184, 48, 156, 156],
  [390, 195, 48, 191, 191],
  [861, 180.81, 125, 123, 157],
  [1024, 214, 125, 146, 188],
  [1348, 214, 156.7, 193, 250],
]) {
  test('pass and supporting corners stay inside the column at ' + viewport, () => {
    const height = width / .7
    const size = { width, height, length, left, right }
    const rest = bounds(size, 0)
    assert.ok(rest.min <= 0 && rest.max >= 0)
    for (const roll of [-.08, 0, .08]) {
      const { min, max, up } = bounds(size, roll)
      assert.ok(max >= min && up > 0)
      for (const [dx, dy, degrees] of [[0, 0, 0], [-.061, .059, -6], [.0795, .0458, 7]]) {
        const angle = degrees * Math.PI / 180
        for (const x of [-width / 2, width / 2]) {
          for (const y of [-height / 2, height / 2]) {
            const a = x * Math.cos(angle) - y * Math.sin(angle) + dx * width
            const b = y * Math.cos(angle) + x * Math.sin(angle) + dy * height
            const px = a * Math.cos(roll) + b * Math.sin(roll)
            const py = b * Math.cos(roll) - a * Math.sin(roll)
            assert.ok(px + min * 100 >= -left - 1e-6)
            assert.ok(px + max * 100 <= right + 1e-6)
            assert.ok(py - up * 100 >= -length - height / 2 - 1e-6)
          }
        }
      }
    }
  })
}
