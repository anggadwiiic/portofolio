import { useEffect, useRef, useState } from 'react'
import { Button, Container, IconButton, Status } from './Controls.jsx'

function NavigationLinks({ layout, active, onClick }) {
  return (
    <nav className="nav-links mono" aria-label={layout.accessibility.primaryNavigation}>
      {['work', 'about'].map(id => (
        <a key={id} href={layout.home + '#' + id} onClick={onClick}
          aria-current={active === '#' + id ? 'location' : undefined}>
          {layout.navigation[id]}
        </a>
      ))}
    </nav>
  )
}

export default function Header({ layout, isCase }) {
  const menu = useRef(null)
  const [hash, setHash] = useState('')
  const active = isCase ? '#work' : hash
  const { navigation, accessibility } = layout

  useEffect(() => {
    function sync() {
      setHash(window.location.hash)
      menu.current?.hidePopover?.()
    }
    window.addEventListener('hashchange', sync)
    window.addEventListener('pageshow', sync)
    const desktop = window.matchMedia('(width > 860px)')
    desktop.addEventListener('change', sync)
    sync()
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('pageshow', sync)
      desktop.removeEventListener('change', sync)
    }
  }, [])

  const contact = <Button href={layout.mail}>{navigation.contact}</Button>
  return (
    <header className="masthead">
      <a className="skip" href="#main">{accessibility.skipToContent}</a>
      <Container className="bar">
        <a href={layout.home} className="brand mono" aria-label={[layout.name, layout.role, accessibility.home].join(' · ')}>
          {layout.wordmark}<span className="brand-rule" aria-hidden="true" />
          <span className="role-full">{layout.role}</span>
          <span className="role-short">{layout.shortRole}</span>
        </a>
        <NavigationLinks layout={layout} active={active} />
        <div className="bar-actions">
          <Status>{layout.availability}</Status>
          {contact}
        </div>
        <IconButton label={navigation.menu} popoverTarget="mobile-nav">
          <span aria-hidden="true" className="menu-lines" />
        </IconButton>
        <div ref={menu} popover="auto" id="mobile-nav">
          <NavigationLinks layout={layout} active={active} onClick={() => menu.current.hidePopover()} />
          <Status>{layout.availability}</Status>
          {contact}
        </div>
      </Container>
    </header>
  )
}
