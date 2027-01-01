import { useEffect, useRef } from 'react'
import StaticPass from '../home/StaticPass.jsx'
import { mountLanyard } from './motion.js'

export default function Lanyard({ onReady, ...props }) {
  const root = useRef(null)
  const card = useRef(null)
  const stackOne = useRef(null)
  const stackTwo = useRef(null)
  const strapSvg = useRef(null)
  const strapBody = useRef(null)
  const strapLeft = useRef(null)
  const strapRight = useRef(null)

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const controller = mountLanyard({
      root: root.current,
      card: card.current,
      stackOne: stackOne.current,
      stackTwo: stackTwo.current,
      strapSvg: strapSvg.current,
      strapBody: strapBody.current,
      strapLeft: strapLeft.current,
      strapRight: strapRight.current,
    }, reducedMotion)
    onReady?.(controller.playEntrance)
    return () => {
      onReady?.(null)
      controller.dispose()
    }
  }, [onReady])

  return (
    <div className="lanyard-slot">
      <StaticPass
        {...props}
        refs={{ root, card, stackOne, stackTwo, strapSvg, strapBody, strapLeft, strapRight }}
      />
    </div>
  )
}
