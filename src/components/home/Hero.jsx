import { Fragment, useEffect, useRef } from 'react'
import { ArrowDownRight } from '@phosphor-icons/react/dist/ssr/ArrowDownRight'
import { Button, Container } from '../layout/Controls.jsx'
import Lanyard from '../lanyard/Lanyard.jsx'

function Introduction({ phrases }) {
  return (
    <p className="hero-intro">
      {phrases.map((phrase, index) => (
        <Fragment key={index}>
          {index > 0 && ' '}
          <span className="intro-phrase">
            {phrase.split(' ').map((word, i) => (
              <Fragment key={i}>{i > 0 && ' '}<span className="intro-word">{word}</span></Fragment>
            ))}
          </span>
        </Fragment>
      ))}
    </p>
  )
}

export default function Hero({ page }) {
  const { hero, layout, name, role } = page
  const root = useRef(null)
  const surname = name.lastIndexOf(' ')
  const givenWords = name.slice(0, surname).split(' ')
  const surnameText = name.slice(surname + 1)
  const nameLines = [name.slice(0, surname), surnameText]
  const heroRoleWords = hero.role.split(' ')
  const passRole = hero.pass?.role ?? role
  const passAmp = passRole.indexOf('&')
  const passRoleLines = passAmp > 0
    ? [passRole.slice(0, passAmp).trim(), passRole.slice(passAmp)]
    : [passRole]

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches || location.hash || window.scrollY ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return

    let cancelled = false
    let animation
    function stop() {
      cancelled = true
      animation?.revert()
    }
    motion.addEventListener('change', stop)
    import('./entrance.js').then(({ enter }) => {
      if (!cancelled && !window.scrollY && !location.hash) animation = enter(root.current)
    }).catch(stop)
    return () => {
      motion.removeEventListener('change', stop)
      stop()
    }
  }, [])

  return (
    <section ref={root} className="hero" aria-labelledby="identity">
      <Container className="hero-grid">
        <div className="hero-head">
          <p className="hero-label mono">{hero.eyebrow} / {layout.year}</p>
          <h1 id="identity" aria-label={name + ', ' + hero.role}>
            <span className="identity-line identity-given">
              {givenWords.map((word, i) => (
                <Fragment key={i}>{i > 0 && ' '}<span className="given-word">{word}</span></Fragment>
              ))}
            </span>{' '}
            <span className="identity-line surname">
              <span>{surnameText}</span>
              <span className="name-rule" aria-hidden="true" />
            </span>{' '}
            <span className="identity-line hero-role">
              {heroRoleWords.map((word, i) => (
                <Fragment key={i}>{i > 0 && ' '}<span className="role-word">{word}</span></Fragment>
              ))}
            </span>
          </h1>
        </div>
        <div className="hero-body">
          <Introduction phrases={hero.introduction} />
          <div className="hero-actions">
            <Button href="#work" icon={ArrowDownRight}>{hero.work}</Button>
            <Button href="#about" icon={ArrowDownRight} variant="secondary">{hero.about}</Button>
          </div>
        </div>
        {hero.pass && (
          <Lanyard pass={hero.pass} year={layout.year} nameLines={nameLines} roleLines={passRoleLines} />
        )}
      </Container>
    </section>
  )
}
