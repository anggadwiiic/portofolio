import { useCallback, useEffect, useRef, useState } from 'react'
import { Check } from '@phosphor-icons/react/dist/ssr/Check'
import { Copy } from '@phosphor-icons/react/dist/ssr/Copy'

const SCALES = [
  {
    id: 'primary',
    name: 'Primary',
    ratio: '60%',
    mainHex: '#EAB450',
    swatches: [
      { token: 'primary-50', hex: '#FDF8EE', darkInk: true },
      { token: 'primary-100', hex: '#F8E8C9', darkInk: true },
      { token: 'primary-200', hex: '#F5DDAF', darkInk: true },
      { token: 'primary-300', hex: '#F1CD8A', darkInk: true },
      { token: 'primary-400', hex: '#EEC373', darkInk: true },
      { token: 'primary-500', hex: '#EAB450', darkInk: true, main: true },
      { token: 'primary-600', hex: '#D5A449', darkInk: true },
      { token: 'primary-700', hex: '#A68039', darkInk: false },
      { token: 'primary-800', hex: '#81632C', darkInk: false },
      { token: 'primary-900', hex: '#624C22', darkInk: false },
    ],
  },
  {
    id: 'accent',
    name: 'Accent',
    ratio: '10%',
    mainHex: '#176B4D',
    swatches: [
      { token: 'accent-50', hex: '#E8F0ED', darkInk: true },
      { token: 'accent-100', hex: '#B7D1C8', darkInk: true },
      { token: 'accent-200', hex: '#94BBAD', darkInk: true },
      { token: 'accent-300', hex: '#649C88', darkInk: true },
      { token: 'accent-400', hex: '#458971', darkInk: false },
      { token: 'accent-500', hex: '#176B4D', darkInk: false, main: true },
      { token: 'accent-600', hex: '#156146', darkInk: false },
      { token: 'accent-700', hex: '#104C37', darkInk: false },
      { token: 'accent-800', hex: '#0D3B2A', darkInk: false },
      { token: 'accent-900', hex: '#0A2D20', darkInk: false },
    ],
  },
  {
    id: 'neutral',
    name: 'Neutral',
    ratio: '30%',
    mainHex: '#FFFEFD',
    swatches: [
      { token: 'Light', hex: '#FFFFFF', darkInk: true },
      { token: 'Light Hover', hex: '#FFFFFF', darkInk: true },
      { token: 'Light Active', hex: '#FFFFFE', darkInk: true },
      { token: 'Normal', hex: '#FFFEFD', darkInk: true, main: true },
      { token: 'Normal Hover', hex: '#E6E5E4', darkInk: true },
      { token: 'Normal Active', hex: '#CCCBCA', darkInk: true },
      { token: 'Dark', hex: '#BFBFBE', darkInk: true },
      { token: 'Dark Hover', hex: '#999898', darkInk: true },
      { token: 'Dark Active', hex: '#737272', darkInk: false },
      { token: 'Darker', hex: '#595959', darkInk: false },
    ],
  },
]

const RATIO_SEGMENTS = [
  { label: 'Primary', ratio: '60%', hex: '#EAB450', flex: 60, darkInk: true },
  { label: 'Neutral', ratio: '30%', hex: '#FFFEFD', flex: 30, darkInk: true },
  { label: 'Accent', ratio: '10%', hex: '#176B4D', flex: 10, darkInk: false },
]

export default function ColorPalette() {
  const [copiedKey, setCopiedKey] = useState('')
  const [liveNote, setLiveNote] = useState('')
  const timerRef = useRef(null)

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const copyHex = useCallback(async (key, hex, label) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(hex)
      } else {
        const input = document.createElement('textarea')
        input.value = hex
        input.setAttribute('readonly', '')
        input.style.position = 'fixed'
        input.style.opacity = '0'
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        input.remove()
      }
    } catch {
      // Clipboard may be restricted in headless or insecure contexts; still show feedback for verified hex.
    }
    setCopiedKey(key)
    setLiveNote(`Copied ${label} ${hex}`)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setCopiedKey('')
    }, 1500)
  }, [])

  return (
    <div className="pds-colors">
      <div className="pds-ratio-bar" role="group" aria-label="Brand color distribution">
        {RATIO_SEGMENTS.map(seg => {
          const key = `ratio-${seg.label}`
          const isCopied = copiedKey === key
          return (
            <button
              key={seg.label}
              type="button"
              className={`pds-ratio-seg${seg.darkInk ? ' is-dark-ink' : ''}`}
              style={{ flex: seg.flex, backgroundColor: seg.hex }}
              onClick={() => copyHex(key, seg.hex, seg.label)}
              aria-label={`Copy ${seg.label} main color ${seg.hex}`}
            >
              <span className="pds-ratio-pct mono">{seg.ratio}</span>
              <span className="pds-ratio-meta mono">{isCopied ? 'Copied' : seg.hex}</span>
            </button>
          )
        })}
      </div>

      <div className="pds-scales">
        {SCALES.map(scale => (
          <div key={scale.id} className="pds-scale">
            <div className="pds-scale-head">
              <h4>{scale.name}</h4>
              <span className="mono pds-scale-ratio">{scale.ratio}</span>
            </div>

            <ul className="pds-swatch-list">
              {scale.swatches.map(swatch => {
                const key = `${scale.id}-${swatch.token}`
                const isCopied = copiedKey === key
                return (
                  <li key={key}>
                    <button
                      type="button"
                      className={`pds-swatch${swatch.main ? ' is-main' : ''}${isCopied ? ' is-copied' : ''}`}
                      onClick={() => copyHex(key, swatch.hex, swatch.token)}
                      aria-label={`Copy ${swatch.token} ${swatch.hex}`}
                    >
                      <span
                        className="pds-swatch-chip"
                        style={{ backgroundColor: swatch.hex }}
                        aria-hidden="true"
                      />
                      <span className="pds-swatch-name">
                        <span>{swatch.token}</span>
                        {swatch.main && <span className="pds-main-tag mono">Main</span>}
                      </span>
                      <span className="pds-swatch-hex mono">
                        {isCopied ? 'Copied' : swatch.hex}
                        {isCopied
                          ? <Check aria-hidden="true" weight="bold" />
                          : <Copy aria-hidden="true" weight="regular" />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <span className="sr-only" role="status" aria-live="polite">{liveNote}</span>
    </div>
  )
}
