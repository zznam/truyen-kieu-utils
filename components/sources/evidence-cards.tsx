'use client'

import Link from 'next/link'
import { type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { MAX_CARDS, type EditSource, type Source } from '@/lib/bibliography'
import { evidenceSlip } from '@/lib/bibliography-export'
import { excerpt } from '@/lib/reading-room'
import { passageText } from '@/lib/kieu'
import { downloadText } from '@/components/download-text'

export type SlipDraft = { locator: string; quotation: string; start: string; end: string }
export function EvidenceCards({
  source,
  edit,
  draft,
  changeDraft,
  notify,
}: {
  source: Source
  edit: EditSource
  draft: SlipDraft
  changeDraft: (changes: Partial<SlipDraft>) => void
  notify: (s: string) => void
}) {
  const { locator, quotation, start, end } = draft
  const range = start || end ? { start: Number(start), end: Number(end) } : null
  const lines = range ? excerpt(range) : []
  function add(event: FormEvent) {
    event.preventDefault()
    if (!locator.trim() || !quotation.trim() || (range && !lines.length)) return
    const card = {
      id: crypto.randomUUID(),
      locator: locator.trim(),
      quotation: quotation.trim(),
      range,
    }
    if (!edit(s => ({ ...s, cards: [...s.cards, card] })))
      return notify('Không thể thêm phiếu. Hãy kiểm tra lại nguồn đang mở.')
    changeDraft({ locator: '', quotation: '', start: '', end: '' })
    notify('Đã lưu phiếu trích.')
  }
  return (
    <section className="bs-panel">
      <h2>Phiếu trích</h2>
      <form className="bs-stack" onSubmit={add}>
        <label>
          Trang, mục hoặc đoạn trong nguồn
          <input
            required
            maxLength={80}
            placeholder="tr. 24–25, mục 2…"
            value={locator}
            onChange={e => changeDraft({ locator: e.target.value })}
          />
        </label>
        <label>
          Lời trích từ tài liệu
          <textarea
            required
            rows={3}
            maxLength={600}
            value={quotation}
            onChange={e => changeDraft({ quotation: e.target.value })}
          />
        </label>
        <fieldset className="bs-stack">
          <legend>Đối chiếu với bản Kiều trong ứng dụng (tùy chọn)</legend>
          <div className="bs-fields">
            <label>
              Từ dòng
              <input
                inputMode="numeric"
                pattern="[0-9]+"
                maxLength={5}
                value={start}
                onChange={e => changeDraft({ start: e.target.value })}
              />
            </label>
            <label>
              Đến dòng
              <input
                inputMode="numeric"
                pattern="[0-9]+"
                maxLength={5}
                value={end}
                onChange={e => changeDraft({ end: e.target.value })}
              />
            </label>
          </div>
          {range &&
            (lines.length ? (
              <blockquote>{passageText(lines)}</blockquote>
            ) : (
              <p role="status">Chọn từ 1 đến 40 dòng liên tiếp trong bản này.</p>
            ))}
        </fieldset>
        <Button
          type="submit"
          disabled={
            !locator.trim() ||
            !quotation.trim() ||
            (!!range && !lines.length) ||
            source.cards.length >= MAX_CARDS
          }
        >
          Lưu phiếu trích
        </Button>
      </form>
      <p>
        {source.cards.length}/{MAX_CARDS} phiếu đã lưu
      </p>
      {source.cards.map(card => (
        <article key={card.id} className="bs-slip">
          <h3>{card.locator}</h3>
          <blockquote>{card.quotation}</blockquote>
          {card.range && (
            <p className="bs-actions">
              <Link
                className="text-link"
                href={'/reading-room?from=' + card.range.start + '&to=' + card.range.end}
              >
                Đọc dòng {card.range.start}–{card.range.end}
              </Link>
              <Link
                className="text-link"
                href={'/essay?from=' + card.range.start + '&to=' + card.range.end}
              >
                Dùng đoạn Kiều trong bài văn
              </Link>
            </p>
          )}
          <div className="bs-actions">
            <Button
              variant="outline"
              onClick={() =>
                downloadText(
                  evidenceSlip(source, card),
                  'phieu-trich.txt',
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải phiếu có dẫn nguồn
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                if (window.confirm('Xóa phiếu trích này?'))
                  edit(s => ({ ...s, cards: s.cards.filter(c => c.id !== card.id) }))
              }}
            >
              Xóa phiếu
            </Button>
          </div>
        </article>
      ))}
    </section>
  )
}
