import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, extend, useFrame, useThree } from '@react-three/fiber'
import { BallCollider, CuboidCollider, Physics, RigidBody, useRapier, useRopeJoint, useSphericalJoint } from '@react-three/rapier'
import { CatmullRomCurve3, Vector3 } from 'three'
import { MeshLineGeometry, MeshLineMaterial } from 'meshline'
import { artworkFor } from './artwork.js'
import { controller } from './motion.js'

extend({ MeshLineGeometry, MeshLineMaterial })
const origin = [0, 0, 0]
const dt = 1 / 60

function Rig({ size, artwork, visible, onReady, fail }) {
  const fixed = useRef(), a = useRef(), b = useRef(), c = useRef()
  const card = useRef(), target = useRef(), face = useRef(), line = useRef(), color = useRef()
  const control = useRef(), drawn = useRef(false)
  const { invalidate, gl, size: viewport } = useThree()
  const { step } = useRapier()
  const w = size.width / 100, h = size.height / 100, length = size.length / 100
  const joint = [origin, origin, length / 3]
  useRopeJoint(fixed, a, joint)
  useRopeJoint(a, b, joint)
  useRopeJoint(b, c, joint)
  useSphericalJoint(c, card, [origin, [0, h / 2, 0]])

  const curve = useMemo(() => new CatmullRomCurve3(
    Array.from({ length: 5 }, () => new Vector3()), false, 'chordal'), [])
  const maps = useMemo(() => artworkFor(size, artwork), [size, artwork])
  useEffect(() => () => {
    for (const map of Object.values(maps)) if (map.isTexture) map.dispose()
  }, [maps])

  useEffect(() => {
    const rig = controller(size, card.current, target.current, [a.current, b.current, c.current], invalidate)
    control.current = rig
    const hover = () => invalidate()
    size.art.addEventListener('pointerenter', hover)
    size.art.addEventListener('pointerleave', hover)
    size.art.addEventListener('transitionrun', hover)
    invalidate()
    return () => {
      control.current = null
      rig.dispose()
      size.art.removeEventListener('pointerenter', hover)
      size.art.removeEventListener('pointerleave', hover)
      size.art.removeEventListener('transitionrun', hover)
    }
  }, [size, invalidate])
  useLayoutEffect(() => {
    if (visible) invalidate()
    else control.current?.release()
  }, [visible, invalidate])

  const elapsed = useRef(0)
  useFrame(({ scene, camera }, delta) => {
    const rig = control.current
    if (!rig || !visible) return
    try {
      if (!rig.sleeping()) {
        elapsed.current += Math.min(delta, .066)
        while (elapsed.current >= dt && !rig.sleeping()) {
          rig.before(dt)
          step(dt)
          rig.after(dt)
          elapsed.current -= dt
        }
        invalidate()
      } else elapsed.current = 0
      rig.project(face.current, curve)
      line.current.setPoints(curve.getPoints(24))
      const hover = getComputedStyle(size.art).getPropertyValue('--pass-color')
      color.current.opacity = Number(hover)
      if (size.art.getAnimations().length) invalidate()
      camera.position.y = (size.length - 45) / 200
      gl.render(scene, camera)
      if (!drawn.current && gl.info.render.calls >= 3 && !gl.getContext().isContextLost()) {
        if (gl.getContext().getError() !== gl.getContext().NO_ERROR) return fail()
        drawn.current = true
        onReady()
      }
    } catch {
      fail()
    }
  }, 1)

  return (
    <>
      <RigidBody ref={fixed} type="fixed" colliders={false} position={[0, h / 2 + length, 0]} />
      {[a, b, c].map((ref, i) => (
        <RigidBody key={i} ref={ref} colliders={false} linearDamping={5}
          enabledTranslations={[true, true, false]} lockRotations
          position={[0, h / 2 + (2 - i) * length / 3, 0]}>
          <BallCollider args={[.025]} mass={.2} sensor />
        </RigidBody>
      ))}
      <RigidBody ref={target} type="kinematicPosition" colliders={false} />
      <RigidBody ref={card} colliders={false} linearDamping={5} angularDamping={5}
        enabledTranslations={[true, true, false]} additionalSolverIterations={8}>
        <CuboidCollider args={[w / 2, h / 2, .018]} mass={1} />
      </RigidBody>
      <mesh frustumCulled={false} renderOrder={-1}>
        <meshLineGeometry ref={line} />
        <meshLineMaterial transparent depthWrite={false} map={maps.strap} useMap={1}
          resolution={[viewport.width, viewport.height]} lineWidth={2 * size.band / viewport.height} />
      </mesh>
      <group ref={face}>
        <mesh>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial transparent map={maps.front} />
        </mesh>
        <mesh position={[0, maps.photoY / 100, .001]} renderOrder={1}>
          <planeGeometry args={[maps.side / 100, maps.side / 100]} />
          <meshBasicMaterial ref={color} transparent opacity={0} map={maps.color} />
        </mesh>
        <mesh rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial transparent map={maps.back} />
        </mesh>
      </group>
    </>
  )
}

export default function Scene(props) {
  const { size, fail } = props
  const height = size.height + size.length + 45
  const width = size.right * 2
  const canvas = useRef()
  useEffect(() => {
    const element = canvas.current
    element?.addEventListener('webglcontextlost', fail)
    return () => element?.removeEventListener('webglcontextlost', fail)
  }, [fail])
  return (
    <div className="pass-scene" aria-hidden="true" style={{ width, height }}>
      <Canvas ref={canvas} orthographic flat frameloop="demand" style={{ pointerEvents: 'none' }}
        dpr={size.mobile ? 1.5 : 2}
        camera={{ zoom: 100, position: [0, 0, 10] }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
        <Suspense fallback={null}>
          <Physics paused interpolate={false} gravity={[0, -40, 0]} timeStep={dt}>
            <Rig key={[width, height, size.width, size.left].join(':')} {...props} />
          </Physics>
        </Suspense>
      </Canvas>
    </div>
  )
}
