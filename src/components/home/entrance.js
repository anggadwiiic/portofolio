import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(CustomEase)
const ease = CustomEase.create('hero-settle', '0.16,1,0.3,1')

export function enter(root, onPassEnter) {
  const html = document.documentElement

  return gsap.context(() => {
    // Lock GSAP-controlled children before removing page-boot so nothing flashes visible.
    gsap.set('.hero-intro', { y: 10, filter: 'blur(4px)' })
    gsap.set('.intro-word', { opacity: 0 })
    gsap.set('.hero-actions', { opacity: 0, y: 12 })

    // Trigger CSS 880ms blur-reveal on masthead and hero heading in sync with GSAP.
    html.classList.remove('page-boot')

    // Launch anchored Lanyard drop via timer so it never stalls behind ticker lagSmoothing.
    const dropTimer = window.setTimeout(() => onPassEnter?.(), 90)

    const timeline = gsap.timeline({ defaults: { ease, clearProps: 'transform,opacity,filter' } })
    timeline
      .to('.hero-intro', { y: 0, filter: 'blur(0px)', duration: 0.72 }, 0.22)
      .to('.intro-word', {
        opacity: 1,
        duration: 0.72,
        stagger: 0.042,
      }, 0.22)
      .to('.hero-actions', { opacity: 1, y: 0, duration: 0.65 }, 0.84)

    return () => clearTimeout(dropTimer)
  }, root)
}
