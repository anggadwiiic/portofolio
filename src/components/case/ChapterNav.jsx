import { useEffect, useRef } from 'react'
import { observeSections } from '../../lib/section-navigation.js'
import { Container } from '../layout/Controls.jsx'

export default function ChapterNav({ navigation, label }) {
  const navRef = useRef(null)

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return undefined
    return observeSections(nav)
  }, [navigation])

  if (!navigation?.length) return null

  return (
    <div className="case-chapter-bar">
      <Container>
        <nav ref={navRef} className="case-chapter-nav mono" aria-label={label}>
          {navigation.map(item => (
            <a key={item.id} href={'#' + item.id}>{item.label}</a>
          ))}
        </nav>
      </Container>
    </div>
  )
}
