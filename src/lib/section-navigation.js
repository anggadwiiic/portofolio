// Bind after hydration. Native fragment links also work before this runs.
export function observeSections(nav) {
  const entries = Array.from(nav.querySelectorAll('a[href^="#"]'), link => ({
    link, section: document.getElementById(link.hash.slice(1)),
  })).filter(entry => entry.section)
  if (!entries.length) return () => {}

  let current
  function update() {
    const edge = nav.getBoundingClientRect().bottom + 16
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
    const active = atEnd ? entries.at(-1)
      : entries.findLast(entry => entry.section.getBoundingClientRect().top <= edge + 1) ?? entries[0]
    if (current === active.link) return
    current?.removeAttribute('aria-current')
    current = active.link
    current.setAttribute('aria-current', 'location')
    const bounds = nav.getBoundingClientRect()
    const item = current.getBoundingClientRect()
    if (item.left < bounds.left) nav.scrollLeft += item.left - bounds.left
    if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right
  }

  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  return () => {
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
    current?.removeAttribute('aria-current')
  }
}
