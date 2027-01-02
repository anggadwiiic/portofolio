import { useState } from 'react'

const WEIGHTS = [
  { value: 400, label: 'Regular', code: '400' },
  { value: 500, label: 'Medium', code: '500' },
  { value: 600, label: 'SemiBold', code: '600' },
  { value: 700, label: 'Bold', code: '700' },
]

const SPECIMENS = [
  {
    group: 'Heading',
    name: 'Heading Large',
    size: 36,
    lineHeight: 44,
    sample: 'Rangkuman Penjualan',
  },
  {
    group: 'Heading',
    name: 'Heading Medium',
    size: 32,
    lineHeight: 40,
    sample: 'Selamat Datang',
  },
  {
    group: 'Heading',
    name: 'Heading Small',
    size: 28,
    lineHeight: 36,
    sample: 'Kelola Pesanan Parcel',
  },
  {
    group: 'Paragraph',
    name: 'Paragraph Large',
    size: 18,
    lineHeight: 24,
    sample: 'Atur pesanan, konfirmasi pembayaran, dan kartu ucapan dalam satu tampilan.',
  },
  {
    group: 'Paragraph',
    name: 'Paragraph Medium',
    size: 16,
    lineHeight: 20,
    sample: 'Parcel Piring Ramadhan Deluxe siap dikirim ke alamat penerima.',
  },
  {
    group: 'Paragraph',
    name: 'Paragraph Small',
    size: 12,
    lineHeight: 16,
    sample: 'Status pengiriman diperbarui otomatis saat kurir menyelesaikan pengantaran.',
  },
]

export default function TypographyShowcase() {
  const [weight, setWeight] = useState(600)

  return (
    <div className="pds-typo">
      <div className="pds-typo-header">
        <div className="pds-typo-specimen">
          <span className="pds-typo-aa" style={{ fontWeight: weight }} aria-hidden="true">Aa</span>
          <div className="pds-typo-identity">
            <h4 className="pds-typo-family" style={{ fontWeight: 700 }}>Nunito</h4>
            <p className="pds-typo-weights mono">Regular 400 · Medium 500 · SemiBold 600 · Bold 700</p>
          </div>
        </div>

        <div className="pds-weight-bar" role="group" aria-label="Font weight">
          {WEIGHTS.map(w => {
            const active = w.value === weight
            return (
              <button
                key={w.value}
                type="button"
                className={`pds-weight-btn mono${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setWeight(w.value)}
              >
                {w.label}
              </button>
            )
          })}
        </div>
      </div>

      <ul className="pds-type-scale">
        {SPECIMENS.map(item => (
          <li key={item.name} className="pds-type-row">
            <div className="pds-type-meta">
              <span className="pds-type-name">{item.name}</span>
              <span className="pds-type-metrics mono">{item.size}px / {item.lineHeight}px</span>
            </div>
            <p
              className={`pds-type-sample pds-type-sample--${item.size}`}
              style={{ fontWeight: weight }}
            >
              {item.sample}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
