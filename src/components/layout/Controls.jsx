import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'

export function Container({ children, className = '' }) {
  return <div className={'shell ' + className}>{children}</div>
}

export function Button({ children, variant = 'primary', icon: Icon = ArrowUpRight, ...props }) {
  const Element = props.href ? 'a' : 'button'
  return (
    <Element className={'action ' + variant} {...props}>
      {children}
      <Icon aria-hidden="true" weight="bold" />
    </Element>
  )
}

export function IconButton({ label, children, ...props }) {
  return <button type="button" className="icon-button" aria-label={label} {...props}>{children}</button>
}

export function SectionLabel({ children }) {
  return <h2 className="section-label mono">{children}</h2>
}

export function Status({ children }) {
  return <span className="availability mono">{children}</span>
}
