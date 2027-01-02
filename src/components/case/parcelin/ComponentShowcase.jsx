import { useState } from 'react'
import { CaretRight } from '@phosphor-icons/react/dist/ssr/CaretRight'
import { ChatCircleDots } from '@phosphor-icons/react/dist/ssr/ChatCircleDots'
import { Check } from '@phosphor-icons/react/dist/ssr/Check'
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle'
import { House } from '@phosphor-icons/react/dist/ssr/House'
import { Receipt } from '@phosphor-icons/react/dist/ssr/Receipt'
import { ShoppingCartSimple } from '@phosphor-icons/react/dist/ssr/ShoppingCartSimple'
import { Star } from '@phosphor-icons/react/dist/ssr/Star'
import { User } from '@phosphor-icons/react/dist/ssr/User'
import { WarningCircle } from '@phosphor-icons/react/dist/ssr/WarningCircle'
import { X } from '@phosphor-icons/react/dist/ssr/X'

const GROUPS = [
  { id: 'buttons', label: 'Buttons' },
  { id: 'fields', label: 'Text Fields' },
  { id: 'navigation', label: 'Bottom Navigation' },
  { id: 'controls', label: 'Selection Controls' },
  { id: 'cards', label: 'Product Cards' },
  { id: 'progress', label: 'Order Progress' },
]

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda', Icon: House },
  { id: 'riwayat', label: 'Riwayat', Icon: Receipt },
  { id: 'pesan', label: 'Pesan', Icon: ChatCircleDots },
  { id: 'profil', label: 'Profil', Icon: User },
]

const PROGRESS_STEPS = [
  { id: 'dibayar', label: 'Dibayar', date: '12 Jul 2026', time: '08.03' },
  { id: 'dikemas', label: 'Dikemas', date: '12 Jul 2026', time: '10.50' },
  { id: 'dikirim', label: 'Dikirim', date: '14 Jul 2026', time: '12.13' },
  { id: 'selesai', label: 'Selesai', date: '15 Jul 2026', time: '10.09' },
]

function ButtonsDemo() {
  const [pressedLabel, setPressedLabel] = useState('')

  return (
    <div className="pds-comp-stack">
      <div className="pds-btn-grid">
        <div className="pds-demo-item">
          <span className="pds-demo-caption mono">Filled Primary</span>
          <button
            type="button"
            className="pds-ui-btn pds-ui-btn--primary"
            onClick={() => setPressedLabel('Mulai Berjualan')}
          >
            <span>Mulai Berjualan</span>
            <CaretRight aria-hidden="true" weight="bold" />
          </button>
        </div>

        <div className="pds-demo-item">
          <span className="pds-demo-caption mono">Filled Soft</span>
          <button
            type="button"
            className="pds-ui-btn pds-ui-btn--soft"
            onClick={() => setPressedLabel('Tambahkan Produk')}
          >
            <span>Tambahkan Produk</span>
            <CaretRight aria-hidden="true" weight="bold" />
          </button>
        </div>

        <div className="pds-demo-item">
          <span className="pds-demo-caption mono">Outlined</span>
          <button
            type="button"
            className="pds-ui-btn pds-ui-btn--outline"
            onClick={() => setPressedLabel('Lihat Rincian')}
          >
            <span>Lihat Rincian</span>
            <CaretRight aria-hidden="true" weight="bold" />
          </button>
        </div>

        <div className="pds-demo-item">
          <span className="pds-demo-caption mono">Text</span>
          <button
            type="button"
            className="pds-ui-btn pds-ui-btn--text"
            onClick={() => setPressedLabel('Lewati')}
          >
            <span>Lewati</span>
            <CaretRight aria-hidden="true" weight="bold" />
          </button>
        </div>

        <div className="pds-demo-item">
          <span className="pds-demo-caption mono">Disabled</span>
          <button type="button" className="pds-ui-btn pds-ui-btn--disabled" disabled>
            <span>Tidak Tersedia</span>
            <CaretRight aria-hidden="true" weight="bold" />
          </button>
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {pressedLabel ? `Activated ${pressedLabel}` : ''}
      </span>
    </div>
  )
}

function TextFieldsDemo() {
  const [sampleValue, setSampleValue] = useState('Parcel Piring Ramadhan Deluxe')
  const [defaultValue, setDefaultValue] = useState('')

  return (
    <div className="pds-fields-grid">
      <div className="pds-field">
        <label className="pds-field-label" htmlFor="pds-input-default">
          Nama Produk <span aria-hidden="true">*</span>
        </label>
        <div className="pds-input-wrap">
          <input
            id="pds-input-default"
            type="text"
            className="pds-input"
            placeholder="Ketik nama parcel"
            value={defaultValue}
            onChange={e => setDefaultValue(e.target.value)}
            autoComplete="off"
          />
        </div>
        <span className="pds-field-help">Default</span>
      </div>

      <div className="pds-field">
        <label className="pds-field-label" htmlFor="pds-input-focus">
          Nama Produk <span aria-hidden="true">*</span>
        </label>
        <div className="pds-input-wrap pds-input-wrap--focus">
          <input
            id="pds-input-focus"
            type="text"
            className="pds-input"
            value={sampleValue}
            onChange={e => setSampleValue(e.target.value)}
            autoComplete="off"
          />
          {sampleValue && (
            <button
              type="button"
              className="pds-input-clear"
              aria-label="Clear sample text"
              onClick={() => setSampleValue('')}
            >
              <X aria-hidden="true" weight="bold" />
            </button>
          )}
        </div>
        <span className="pds-field-help">Focus &amp; Filled</span>
      </div>

      <div className="pds-field">
        <label className="pds-field-label" htmlFor="pds-input-error">
          Harga Produk <span aria-hidden="true">*</span>
        </label>
        <div className="pds-input-wrap pds-input-wrap--error">
          <input
            id="pds-input-error"
            type="text"
            className="pds-input"
            defaultValue="Rp0"
            aria-invalid="true"
            autoComplete="off"
          />
          <WarningCircle className="pds-input-icon pds-input-icon--error" aria-hidden="true" weight="regular" />
        </div>
        <span className="pds-field-help pds-field-help--error">Harga harus lebih dari Rp0</span>
      </div>

      <div className="pds-field">
        <label className="pds-field-label" htmlFor="pds-input-success">
          Stok Tersedia <span aria-hidden="true">*</span>
        </label>
        <div className="pds-input-wrap pds-input-wrap--success">
          <input
            id="pds-input-success"
            type="text"
            className="pds-input"
            defaultValue="24 paket"
            autoComplete="off"
          />
          <CheckCircle className="pds-input-icon pds-input-icon--success" aria-hidden="true" weight="regular" />
        </div>
        <span className="pds-field-help pds-field-help--success">Stok siap dijual</span>
      </div>

      <div className="pds-field pds-field--disabled">
        <label className="pds-field-label" htmlFor="pds-input-disabled">
          Kode Toko <span aria-hidden="true">*</span>
        </label>
        <div className="pds-input-wrap pds-input-wrap--disabled">
          <input
            id="pds-input-disabled"
            type="text"
            className="pds-input"
            value="PRC-2026"
            disabled
          />
        </div>
        <span className="pds-field-help pds-field-help--muted">Disabled</span>
      </div>
    </div>
  )
}

function BottomNavDemo() {
  const [activeNav, setActiveNav] = useState('beranda')

  return (
    <div className="pds-bnav-demo">
      <div className="pds-bnav-bar" role="group" aria-label="ParcelIn bottom navigation preview">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeNav === id
          return (
            <button
              key={id}
              type="button"
              className={`pds-bnav-item${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setActiveNav(id)}
            >
              <span className="pds-bnav-indicator" aria-hidden="true" />
              <Icon className="pds-bnav-icon" aria-hidden="true" weight={active ? 'fill' : 'regular'} />
              <span className="pds-bnav-label">{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SelectionControlsDemo() {
  const [checks, setChecks] = useState({ gratis: true, kartu: false })
  const [shipping, setShipping] = useState('instan')
  const [chatbot, setChatbot] = useState(true)
  const [autoAccept, setAutoAccept] = useState(false)

  return (
    <div className="pds-controls-grid">
      <fieldset className="pds-ctrl-col">
        <legend className="pds-demo-caption mono">Checkbox</legend>
        <label className="pds-check-label">
          <input
            type="checkbox"
            className="pds-check-input"
            checked={checks.gratis}
            onChange={() => setChecks(prev => ({ ...prev, gratis: !prev.gratis }))}
          />
          <span className="pds-check-box" aria-hidden="true">
            {checks.gratis && <Check weight="bold" />}
          </span>
          <span>Gratis Ongkir</span>
        </label>

        <label className="pds-check-label">
          <input
            type="checkbox"
            className="pds-check-input"
            checked={checks.kartu}
            onChange={() => setChecks(prev => ({ ...prev, kartu: !prev.kartu }))}
          />
          <span className="pds-check-box" aria-hidden="true">
            {checks.kartu && <Check weight="bold" />}
          </span>
          <span>Kartu Ucapan Khusus</span>
        </label>

        <label className="pds-check-label is-disabled">
          <input type="checkbox" className="pds-check-input" disabled />
          <span className="pds-check-box" aria-hidden="true" />
          <span>Pengiriman Luar Pulau</span>
        </label>
      </fieldset>

      <fieldset className="pds-ctrl-col">
        <legend className="pds-demo-caption mono">Radio Button</legend>
        {[
          { id: 'instan', label: 'Kurir Instan' },
          { id: 'sameday', label: 'Same Day' },
          { id: 'reguler', label: 'Reguler' },
        ].map(opt => (
          <label key={opt.id} className="pds-radio-label">
            <input
              type="radio"
              name="pds-shipping-demo"
              className="pds-radio-input"
              checked={shipping === opt.id}
              onChange={() => setShipping(opt.id)}
            />
            <span className="pds-radio-circle" aria-hidden="true" />
            <span>{opt.label}</span>
          </label>
        ))}
      </fieldset>

      <div className="pds-ctrl-col">
        <span className="pds-demo-caption mono">Toggle Switch</span>
        <button
          type="button"
          role="switch"
          aria-checked={chatbot}
          className={`pds-toggle-row${chatbot ? ' is-on' : ''}`}
          onClick={() => setChatbot(prev => !prev)}
        >
          <span className="pds-toggle-track" aria-hidden="true">
            <span className="pds-toggle-thumb" />
          </span>
          <span>Asisten Chatbot</span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={autoAccept}
          className={`pds-toggle-row${autoAccept ? ' is-on' : ''}`}
          onClick={() => setAutoAccept(prev => !prev)}
        >
          <span className="pds-toggle-track" aria-hidden="true">
            <span className="pds-toggle-thumb" />
          </span>
          <span>Terima Otomatis</span>
        </button>
      </div>
    </div>
  )
}

function ProductCardsDemo({ productMedia }) {
  const [selectedCard, setSelectedCard] = useState('ready')
  const [cartAdded, setCartAdded] = useState({ ready: false, preorder: false })

  const cards = [
    {
      id: 'ready',
      badge: 'Ready',
      variant: 'ready',
      title: 'Parcel Piring Ramadhan Deluxe',
      rating: '4.5',
      price: 'Rp500.000',
      media: productMedia?.ready,
    },
    {
      id: 'preorder',
      badge: 'Pre-Order',
      variant: 'preorder',
      title: 'Parcel Piring Ramadhan Deluxe',
      rating: '4.5',
      price: 'Rp500.000',
      media: productMedia?.preorder,
    },
  ]

  return (
    <div className="pds-products-grid">
      {cards.map(card => {
        const isSelected = selectedCard === card.id
        const inCart = cartAdded[card.id]
        return (
          <article
            key={card.id}
            className={`pds-product-card pds-product-card--${card.variant}${isSelected ? ' is-selected' : ''}`}
          >
            <button
              type="button"
              className="pds-product-select"
              aria-pressed={isSelected}
              onClick={() => setSelectedCard(card.id)}
            >
              <div className="pds-product-photo">
                {card.media && (
                  <img
                    src={card.media.src}
                    alt={card.media.alt}
                    width={card.media.width}
                    height={card.media.height}
                    loading="lazy"
                    decoding="async"
                  />
                )}
              </div>
              <div className="pds-product-info">
                <div className="pds-product-top">
                  <h5>{card.title}</h5>
                  <span className="pds-product-rating">
                    <Star aria-hidden="true" weight="fill" />
                    <span>{card.rating}</span>
                  </span>
                </div>
              </div>
            </button>

            <div className="pds-product-foot">
              <span className="pds-product-price">{card.price}</span>
              <button
                type="button"
                className={`pds-product-cart${inCart ? ' is-added' : ''}`}
                aria-label={`${inCart ? 'Remove' : 'Add'} ${card.badge} parcel sample`}
                aria-pressed={inCart}
                onClick={() => setCartAdded(prev => ({ ...prev, [card.id]: !prev[card.id] }))}
              >
                {inCart
                  ? <Check aria-hidden="true" weight="bold" />
                  : <ShoppingCartSimple aria-hidden="true" weight="bold" />}
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}

function OrderProgressDemo() {
  // activeStep 0..3: 0=Dibayar current, 1=Dikemas current, 2=Dikirim current (matching reference row 1), 3=All completed (matching reference row 2)
  const [stageIndex, setStageIndex] = useState(2)
  const allCompleted = stageIndex === 3

  return (
    <div className="pds-progress-wrap">
      <ol className="pds-progress-track" aria-label="Order delivery progress">
        {PROGRESS_STEPS.map((step, i) => {
          const completed = allCompleted ? true : i < stageIndex
          const current = !allCompleted && i === stageIndex
          const state = completed ? 'done' : current ? 'current' : 'upcoming'

          return (
            <li key={step.id} className={`pds-progress-step is-${state}`}>
              <button
                type="button"
                className="pds-progress-btn"
                aria-current={current ? 'step' : undefined}
                aria-pressed={stageIndex === i}
                onClick={() => setStageIndex(i)}
              >
                <span className="pds-progress-node" aria-hidden="true">
                  {completed && <Check weight="bold" />}
                  {current && <span className="pds-progress-dot" />}
                </span>
                <span className="pds-progress-label">{step.label}</span>
                <span className="pds-progress-meta">
                  {state === 'upcoming' ? 'Menunggu...' : `${step.date} · ${step.time}`}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default function ComponentShowcase({ productMedia }) {
  const [activeGroup, setActiveGroup] = useState('buttons')

  return (
    <div className="pds-components">
      <div className="pds-comp-nav" role="group" aria-label="ParcelIn component groups">
        {GROUPS.map(group => {
          const active = activeGroup === group.id
          return (
            <button
              key={group.id}
              type="button"
              className={`pds-comp-btn mono${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setActiveGroup(group.id)}
            >
              {group.label}
            </button>
          )
        })}
      </div>

      <div className="pds-stage" data-group={activeGroup}>
        {activeGroup === 'buttons' && <ButtonsDemo />}
        {activeGroup === 'fields' && <TextFieldsDemo />}
        {activeGroup === 'navigation' && <BottomNavDemo />}
        {activeGroup === 'controls' && <SelectionControlsDemo />}
        {activeGroup === 'cards' && <ProductCardsDemo productMedia={productMedia} />}
        {activeGroup === 'progress' && <OrderProgressDemo />}
      </div>
    </div>
  )
}
