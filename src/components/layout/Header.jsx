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
  const [open, setOpen] = useState(false)
  const active = isCase ? '#work' : hash
  const { navigation, accessibility } = layout

  function closeMenu() {
    if (menu.current?.matches(':popover-open')) menu.current.hidePopover()
  }

  useEffect(() => {
    const drawer = menu.current
    function onToggle(event) {
      setOpen(event.newState === 'open')
    }
    function sync() {
      setHash(window.location.hash)
      closeMenu()
    }
    drawer?.addEventListener('toggle', onToggle)
    window.addEventListener('hashchange', sync)
    window.addEventListener('pageshow', sync)
    const desktop = window.matchMedia('(width > 860px)')
    desktop.addEventListener('change', sync)
    sync()
    return () => {
      drawer?.removeEventListener('toggle', onToggle)
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('pageshow', sync)
      desktop.removeEventListener('change', sync)
    }
  }, [])

  const desktopContact = <Button href={layout.mail}>{navigation.contact}</Button>
  const mobileContact = <Button href={layout.mail} onClick={closeMenu}>{navigation.contact}</Button>
  return (
    <header className="masthead">
      <a className="skip" href="#main">{accessibility.skipToContent}</a>
      <Container className="bar">
        <a href={layout.home} className="brand mono" aria-label={[layout.name, layout.navRole, accessibility.home].join(' · ')}>
          {layout.wordmark}<span className="brand-rule" aria-hidden="true" />
          <span>{layout.navRole}</span>
        </a>
        <NavigationLinks layout={layout} active={active} />
        <div className="bar-actions">
          <Status>{layout.availability}</Status>
          {desktopContact}
        </div>
        <IconButton
          label={open ? accessibility.closeMenu : accessibility.openMenu}
          aria-expanded={open}
          aria-controls="mobile-nav"
          popoverTarget="mobile-nav"
        >
          <span aria-hidden="true" className="menu-lines" />
        </IconButton>
        <div ref={menu} popover="auto" id="mobile-nav">
          <div className="mobile-nav-inner">
            <NavigationLinks layout={layout} active={active} onClick={closeMenu} />
            <Status>{layout.availability}</Status>
            {mobileContact}
          </div>
        </div>
      </Container>
    </header>
  )
}
