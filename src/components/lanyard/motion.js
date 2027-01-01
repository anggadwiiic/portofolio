import { Euler, Matrix4, Quaternion, Vector3, MathUtils } from 'three'

const { clamp } = MathUtils
const zero = { x: 0, y: 0, z: 0 }
const vector = v => new Vector3(v.x, v.y, v.z)
const orientation = body => new Quaternion().copy(body.rotation())

// Project both offset outlines as well as the face into the safe column.
export function bounds(size, roll) {
  const { width, height, left, right, length } = size
  let min = -Infinity, max = Infinity, up = Infinity
  for (const [x, y, angle] of [[0, 0, 0], [-.061, .059, 6], [.0795, .0458, -7]]) {
    const a = roll + MathUtils.degToRad(angle)
    const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a))
    const dx = x * width * Math.cos(roll) + y * height * Math.sin(roll)
    const dy = x * width * Math.sin(roll) - y * height * Math.cos(roll)
    const half = (width * c + height * s) / 2
    min = Math.max(min, half - left - dx)
    max = Math.min(max, right - half - dx)
    up = Math.min(up, length + height / 2 - dy - (width * s + height * c) / 2)
  }
  return { min: min / 100, max: max / 100, up: up / 100 }
}

export function controller(size, card, target, links, invalidate) {
  const { art, height, length } = size
  const half = height / 200
  const reach = length / 100
  const segment = reach / 3
  const top = new Vector3(0, half, 0)
  const limit = Math.max(0, Math.min(.3, reach * .32, (size.left + size.right - size.width - 56) / (2 * height)))
  let grab, idle = true, released = 0
  const wake = () => {
    idle = false
    links.forEach(link => link.wakeUp())
    card.wakeUp()
    invalidate()
  }
  function rest() {
    idle = true
    card.setTranslation(zero, false)
    card.setRotation({ ...zero, w: 1 }, false)
    card.sleep()
    links.forEach((link, i) => {
      link.setTranslation({ ...zero, y: half + (2 - i) * segment }, false)
      link.sleep()
    })
  }
  function press(e) {
    if (grab || !e.isPrimary || e.button !== 0 || !art.closest('[data-live="true"]')) return
    const center = art.getBoundingClientRect()
    const offset = new Vector3(e.clientX - center.x - center.width / 2,
      center.y + center.height / 2 - e.clientY, 0).multiplyScalar(.01)
    const q = orientation(card)
    const normal = new Vector3(0, 0, 1).applyQuaternion(q)
    offset.z = -offset.dot(normal) / normal.z
    const start = vector(card.translation()).add(offset)
    target.setTranslation(start, true)
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, start, local: offset.applyQuaternion(q.invert()) }
    art.setPointerCapture(e.pointerId)
    art.dataset.dragging = 'true'
    wake()
  }
  function move(e) {
    if (!grab || e.pointerId !== grab.id) return
    if (e.pointerType === 'mouse' && (!e.buttons || e.clientX < 0 || e.clientY < 0 ||
        e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) return release(e)
    const p = grab.start.clone()
    p.x += (e.clientX - grab.x) / 100
    p.y += (grab.y - e.clientY) / 100
    const { min, max } = bounds(size, 0)
    p.x = grab.local.x + clamp(p.x - grab.local.x, min - .15, max + .15)
    p.y = clamp(p.y, grab.local.y - .06, grab.local.y + reach * .85)
    target.setNextKinematicTranslation(p)
  }
  function release(e) {
    if (!grab || (e?.pointerId != null && e.pointerId !== grab.id)) return
    const id = grab.id
    grab = null
    delete art.dataset.dragging
    if (art.hasPointerCapture(id)) art.releasePointerCapture(id)
    if (!card.isValid()) return
    const speed = e?.type === 'pointerup' ? 1 : 0
    card.setLinvel(vector(card.linvel()).clampLength(0, speed * 3), true)
    card.setAngvel(vector(card.angvel()).clampLength(0, speed * 2), true)
    released = 0
    wake()
  }
  function before(dt) {
    const p = vector(card.translation())
    const q = orientation(card)
    const angle = new Euler().setFromQuaternion(q, 'ZXY')
    const omega = card.angvel()
    let twist = 0
    if (grab) {
      const point = grab.local.clone().applyQuaternion(q).add(p)
      const error = vector(target.nextTranslation()).sub(point)
      twist = grab.local.x * .28 + error.x * .18
      const velocity = vector(card.velocityAtPoint(point))
      const impulse = error.multiplyScalar(550).addScaledVector(velocity, -36)
      impulse.z = 0
      impulse.divideScalar(1 + grab.local.lengthSq() * .6)
      card.applyImpulse({ x: 0, y: card.mass() * 40 * dt, z: 0 }, true)
      impulse.multiplyScalar(card.mass() * dt).clampLength(0, card.mass() * 1.9)
      card.applyImpulseAtPoint(impulse, point, true)
    } else {
      card.applyImpulse({ x: (-p.x * 36 - card.linvel().x * 4) * dt, y: 0, z: 0 }, true)
    }
    card.applyTorqueImpulse({
      x: 0, y: ((twist - angle.y) * 45 - omega.y * 4) * dt,
      z: (-angle.z * 50 - omega.z * 4) * dt,
    }, true)
  }
  function after(dt) {
    const p = vector(card.translation())
    const v = vector(card.linvel())
    const q = orientation(card)
    const angle = new Euler().setFromQuaternion(q, 'ZXY')
    const spin = vector(card.angvel()).clampLength(0, 3)
    if (Math.abs(angle.z) > limit) spin.z = 0
    if (Math.abs(angle.y) > .65) spin.y = 0
    angle.z = clamp(angle.z, -limit, limit)
    angle.y = clamp(angle.y, -.65, .65)
    angle.x = 0
    q.setFromEuler(angle)
    const { min, max, up } = bounds(size, angle.z)
    const attach = top.clone().applyQuaternion(q)
    const x = clamp(p.x, Math.max(min, -reach * .9 - attach.x), Math.min(max, reach * .9 - attach.x))
    const rise = reach - Math.sqrt(Math.max(0, reach ** 2 - (x + attach.x) ** 2))
    const y = clamp(p.y, Math.min(up, rise + half - attach.y), Math.min(up, reach * .74))
    if (x !== p.x) v.x = 0
    if (y !== p.y) v.y = 0
    card.setTranslation({ x, y, z: 0 }, true)
    card.setLinvel(v.clampLength(0, 5), true)
    card.setRotation(q, true)
    card.setAngvel(spin, true)
    if (!grab) {
      released += dt
      if (released > .3 && p.length() < .009 && v.length() < .08 &&
          Math.abs(angle.z) + Math.abs(angle.y) < .008 && spin.length() < .08) rest()
    }
  }
  function project(group, curve) {
    group.position.copy(card.translation())
    group.quaternion.copy(card.rotation())
    const m = new Matrix4().makeRotationFromQuaternion(group.quaternion).elements
    const { x, y } = group.position
    art.style.transform = 'matrix(' + [m[0], -m[1], -m[4], m[5], x * 100, -y * 100].join(',') + ')'
    curve.points[0].set(0, half + reach, 0)
    curve.points[3].copy(top).applyQuaternion(group.quaternion).add(group.position)
    // Keep slack behind the badge and end the band perpendicular to its top edge.
    const end = curve.points[3]
    const normal = top.clone().normalize().applyQuaternion(group.quaternion)
    for (const i of [1, 2]) {
      const knot = curve.points[i]
      const straight = knot.lerpVectors(curve.points[0], end, i / 3).y
      knot.lerp(links[i - 1].translation(), .38)
      knot.y = straight
      const gap = knot.clone().sub(end).dot(normal)
      if (gap < .09) knot.addScaledVector(normal, .09 - gap)
    }
    curve.points[4].copy(end).addScaledVector(normal, -.015)
    end.addScaledVector(normal, .06)
  }
  const events = { pointerdown: press, pointermove: move, pointerup: release,
    pointercancel: release, lostpointercapture: release }
  for (const [key, fn] of Object.entries(events)) art.addEventListener(key, fn)
  window.addEventListener('blur', release)
  window.addEventListener('pagehide', release)
  return {
    before, after, project, release, sleeping: () => idle,
    dispose() {
      release()
      for (const [key, fn] of Object.entries(events)) art.removeEventListener(key, fn)
      window.removeEventListener('blur', release)
      window.removeEventListener('pagehide', release)
      art.style.removeProperty('transform')
    },
  }
}
