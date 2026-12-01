'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  editionLabels,
  metadataSchema,
  sourceKinds,
  venueLabels,
  type Metadata,
} from '@/lib/bibliography'

const blank: Metadata = {
  kind: 'book',
  title: '',
  author: '',
  year: '',
  venue: '',
  edition: '',
  url: '',
}

export function CatalogForm({
  initial,
  heading,
  submit,
  cancel,
  markDirty,
}: {
  initial?: Metadata
  heading: string
  submit: (meta: Metadata) => void
  cancel: () => void
  markDirty: () => void
}) {
  const [draft, setDraft] = useState(initial ?? blank)
  const [message, setMessage] = useState('')
  function field<K extends keyof Metadata>(key: K, value: Metadata[K]) {
    markDirty()
    setDraft(previous => ({ ...previous, [key]: value }))
  }
  function save(event: FormEvent) {
    event.preventDefault()
    const parsed = metadataSchema.safeParse(draft)
    if (parsed.success) submit(parsed.data)
    else setMessage('Kiểm tra nhan đề, năm gồm bốn chữ số và địa chỉ http hoặc https.')
  }
  return (
    <form className="bs-panel" onSubmit={save}>
      <h2>{heading}</h2>
      <label>
        Loại tài liệu
        <select
          value={draft.kind}
          onChange={e => field('kind', e.target.value as Metadata['kind'])}
        >
          {Object.entries(sourceKinds).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Nhan đề
        <input
          required
          autoFocus
          maxLength={160}
          value={draft.title}
          onChange={e => field('title', e.target.value)}
        />
      </label>
      <div className="bs-fields">
        <label>
          Tác giả hoặc cơ quan
          <input
            maxLength={120}
            value={draft.author}
            onChange={e => field('author', e.target.value)}
          />
        </label>
        <label>
          Năm xuất bản
          <input
            inputMode="numeric"
            pattern="[1-9][0-9]{3}"
            maxLength={4}
            value={draft.year}
            onChange={e => field('year', e.target.value)}
          />
        </label>
      </div>
      <div className="bs-fields">
        <label>
          {venueLabels[draft.kind]}
          <input
            maxLength={160}
            value={draft.venue}
            onChange={e => field('venue', e.target.value)}
          />
        </label>
        <label>
          {editionLabels[draft.kind]}
          <input
            maxLength={100}
            value={draft.edition}
            onChange={e => field('edition', e.target.value)}
          />
        </label>
      </div>
      <label>
        Địa chỉ mạng
        <input
          type="url"
          placeholder="https://…"
          maxLength={500}
          value={draft.url}
          onChange={e => field('url', e.target.value)}
        />
      </label>
      {message && <p role="alert">{message}</p>}
      <div className="bs-actions">
        <Button type="submit">Lưu thông tin nguồn</Button>
        <Button variant="outline" type="button" onClick={cancel}>
          Hủy
        </Button>
      </div>
    </form>
  )
}
