'use client'

import { useMemo, useState } from 'react'
import type { Ebook } from '@/lib/ebook'
import {
  cardExercises,
  cardFace,
  cardSheet,
  defaultCardSettings,
  verseCards,
  type CardSettings,
} from '@/lib/verse-cards'
import { verseCardHtml } from '@/lib/verse-cards-print'
import { downloadText } from '@/components/download-text'

export function VerseCardPrinter({ book }: { book: Ebook }) {
  const [opened, setOpened] = useState(false)
  return (
    <details
      className="ebook-card verse-card-printer"
      onToggle={event => {
        if (event.currentTarget.open) setOpened(true)
      }}
    >
      <summary>In thẻ thơ hai mặt</summary>
      {opened && <CardOptions book={book} />}
    </details>
  )
}

function CardOptions({ book }: { book: Ebook }) {
  const [settings, setSettings] = useState(defaultCardSettings)
  const [index, setIndex] = useState(1)
  const [back, setBack] = useState(false)
  const [single, setSingle] = useState(false)
  const cards = useMemo(() => verseCards(book), [book])
  const sheetCount = Math.ceil(cards.length / settings.perSheet)
  const sheet = Math.max(1, Math.min(index, sheetCount))
  function set<K extends keyof CardSettings>(key: K, value: CardSettings[K]) {
    setSettings(current => ({ ...current, [key]: value }))
    if (key === 'perSheet') setIndex(1)
    if (key === 'sides' && value !== 'both') setBack(value === 'back')
  }
  function download() {
    if (!cards.length) return
    const html = verseCardHtml(book.title, cards, settings, single ? sheet - 1 : undefined)
    downloadText(
      html,
      single ? 'the-kieu-to-' + sheet + '.html' : 'the-kieu.html',
      'text/html;charset=utf-8'
    )
  }
  return (
    <>
      <p>
        Dùng các đoạn thơ đã chọn để làm thẻ giấy. Mở tệp HTML đã tải rồi chọn lệnh in của trình
        duyệt.
      </p>
      {cards.length > 0 ? (
        <>
          <div className="verse-card-fields">
            <label>
              Bài tập trên thẻ
              <select
                value={settings.exercise}
                onChange={e => set('exercise', e.target.value as CardSettings['exercise'])}
              >
                {Object.entries(cardExercises).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Khổ giấy
              <select
                value={settings.paper}
                onChange={e => set('paper', e.target.value as CardSettings['paper'])}
              >
                <option value="A4">A4</option>
                <option value="Letter">US Letter</option>
              </select>
            </label>
            <label>
              Số thẻ mỗi tờ
              <select
                value={settings.perSheet}
                onChange={e => set('perSheet', Number(e.target.value) as 4 | 8)}
              >
                <option value={4}>4 thẻ</option>
                <option value={8}>8 thẻ</option>
              </select>
            </label>
            <label>
              Cạnh lật giấy
              <select
                value={settings.flip}
                onChange={e => set('flip', e.target.value as CardSettings['flip'])}
              >
                <option value="long">Cạnh dài</option>
                <option value="short">Cạnh ngắn</option>
              </select>
            </label>
            <label>
              Các mặt cần in
              <select
                value={settings.sides}
                onChange={e => set('sides', e.target.value as CardSettings['sides'])}
              >
                <option value="both">Xen kẽ mặt trước và mặt sau</option>
                <option value="front">Chỉ mặt trước</option>
                <option value="back">Chỉ mặt sau</option>
              </select>
            </label>
          </div>
          <p>
            {cards.length} thẻ · {sheetCount} tờ hai mặt. Số thẻ ở mỗi mặt giúp đối chiếu sau khi
            lật giấy.
          </p>
          <div className="ebook-actions">
            <label>
              Tờ xem thử
              <select value={sheet} onChange={e => setIndex(Number(e.target.value))}>
                {Array.from({ length: sheetCount }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Tờ {i + 1}
                  </option>
                ))}
              </select>
            </label>
            {settings.sides === 'both' && (
              <button type="button" className="button secondary" onClick={() => setBack(v => !v)}>
                {back ? 'Xem mặt trước' : 'Xem mặt sau'}
              </button>
            )}
          </div>
          <div
            className="verse-card-grid"
            role="group"
            aria-label={back ? 'Xem thử mặt sau' : 'Xem thử mặt trước'}
          >
            {cardSheet(cards, sheet - 1, settings, back).map((card, i) => {
              if (!card) return <div className="verse-card-blank" key={i} aria-label="Ô trống" />
              const face = cardFace(card, settings.exercise, back)
              return (
                <div key={i}>
                  <small>Thẻ {card.number}</small>
                  <strong>{face.label}</strong>
                  {face.text.map((text, n) => (
                    <p key={n}>{text}</p>
                  ))}
                  {face.ruled && <hr />}
                </div>
              )
            })}
          </div>
          <label className="ebook-check">
            <input type="checkbox" checked={single} onChange={e => setSingle(e.target.checked)} />
            Chỉ tải tờ đang xem
          </label>
          <button type="button" className="button primary" onClick={download}>
            Tải bản in thẻ thơ
          </button>
        </>
      ) : (
        <p>Chọn ít nhất một dòng thơ để tạo thẻ.</p>
      )}
    </>
  )
}
