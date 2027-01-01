export function PassFace({ pass, year, nameLines, roleLines }) {
  return (
    <figure className="pass-face">
      <div className="pass-sheen" aria-hidden="true" />
      <div className="pass-label mono">{pass.label} / {year}</div>
      <img
        className="pass-photo"
        src={pass.src}
        alt={pass.alt}
        width="1254"
        height="1254"
        fetchPriority="high"
        draggable="false"
      />
      <figcaption aria-hidden="true">
        <div className="pass-name">{nameLines[0]}<br />{nameLines[1]}</div>
        <div className="pass-role mono">{roleLines[0]}<br />{roleLines[1]}</div>
      </figcaption>
    </figure>
  )
}

// Static vertical Bézier paths rendered during SSR for immediate paint and no-JS fallback.
const DEFAULT_BODY = 'M 96 0 C 96 54, 96 108, 96 164 L 118 164 C 118 108, 118 54, 118 0 Z'
const DEFAULT_LEFT = 'M 96 0 C 96 54, 96 108, 96 164'
const DEFAULT_RIGHT = 'M 118 0 C 118 54, 118 108, 118 164'

export default function StaticPass({ refs, ...props }) {
  return (
    <div className="static-pass" ref={refs?.root}>
      <svg
        ref={refs?.strapSvg}
        className="pass-strap"
        viewBox="0 0 214 164"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path ref={refs?.strapBody} className="pass-strap-body" d={DEFAULT_BODY} />
        <path ref={refs?.strapLeft} className="pass-strap-edge pass-strap-edge-left" d={DEFAULT_LEFT} />
        <path ref={refs?.strapRight} className="pass-strap-edge pass-strap-edge-right" d={DEFAULT_RIGHT} />
      </svg>
      <div className="pass-spacer" aria-hidden="true" />
      <div className="pass-stage">
        <div ref={refs?.stackTwo} className="pass-stack pass-stack-two" aria-hidden="true" />
        <div ref={refs?.stackOne} className="pass-stack pass-stack-one" aria-hidden="true" />
        <div ref={refs?.card} className="pass-art">
          <PassFace {...props} />
        </div>
      </div>
    </div>
  )
}
