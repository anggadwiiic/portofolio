import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(CustomEase)
const ease = CustomEase.create('hero-settle', '0.16,1,0.3,1')

export function enter(root) {
  // A late chunk must not pull already readable text back into its initial state.
  const paint = performance.getEntriesByName('first-contentful-paint')[0]
  if (paint && performance.now() - paint.startTime > 220) return

  return gsap.context(() => {
    const timeline = gsap.timeline({ defaults: { ease, clearProps: 'transform,opacity' } })
    timeline
      .from('.hero-intro', { y: '0.42em', duration: 0.72 }, 0.34)
      .from('.intro-word', { opacity: 0.6, duration: 0.72, stagger: 0.055 }, 0.34)
      .from('.hero-actions', { y: 12, opacity: 0.72, duration: 0.65 }, 1.18)
  }, root)
}
