export function PassFace({ pass, year, nameLines, roleLines, reverse = false }) {
  if (reverse) {
    return <div className="pass-face pass-reverse">{pass.monogram}</div>
  }

  return (
    <figure className="pass-face">
      <div className="pass-label mono">{pass.label} / {year}</div>
      <img className="pass-photo" src={pass.src} alt={pass.alt} width="1254" height="1254"
        fetchPriority="high" draggable="false" />
      <figcaption aria-hidden="true">
        <div className="pass-name">{nameLines[0]}<br />{nameLines[1]}</div>
        <div className="pass-role mono">{roleLines[0]}<br />{roleLines[1]}</div>
      </figcaption>
    </figure>
  )
}

export default function StaticPass({ children, ...props }) {
  return (
    <div className="static-pass">
      <div className="pass-ribbon" aria-hidden="true" />
      <div className="pass-art">
        <PassFace {...props} />
      </div>
      {children}
    </div>
  )
}
