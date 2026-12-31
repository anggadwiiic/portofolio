import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'
import { Button, Container } from './Controls.jsx'

export default function Footer({ layout }) {
  return (
    <footer id="contact">
      <a className="invitation" href={layout.mail}>
        <Container>
          <span>{layout.invitation}</span>
          <ArrowUpRight aria-hidden="true" />
        </Container>
      </a>
      <Container className="footer-row mono">
        <span>© {layout.year} {layout.name}</span>
        <span>{layout.location}</span>
        <div className="footer-links">
          <Button variant="secondary" href={layout.mail}>{layout.email}</Button>
          {layout.social.map(({ label, href }) => (
            <Button key={href} variant="secondary" href={href}>{label}</Button>
          ))}
        </div>
      </Container>
    </footer>
  )
}
