'use client'

import { Button } from '@/components/ui/button'
import { type ResearchQuery } from '@/lib/research'
import { verses } from '@/lib/kieu'

type Props = {
  draft: ResearchQuery
  onChange: (query: ResearchQuery) => void
  onSubmit: () => void
  issue: string
}
export function QueryForm({ draft, onChange, onSubmit, issue }: Props) {
  function set<K extends keyof ResearchQuery>(key: K, value: ResearchQuery[K]) {
    onChange({ ...draft, [key]: value })
  }
  return (
    <form
      className="research-form"
      onSubmit={event => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <h2>Tra cứu</h2>
      <label>
        Cụm A
        <input value={draft.a} onChange={e => set('a', e.target.value)} maxLength={100} required />
      </label>
      <label>
        Cụm B để đối chiếu
        <input
          value={draft.b}
          onChange={e => set('b', e.target.value)}
          placeholder="Ví dụ: hoa"
          maxLength={100}
        />
      </label>
      {draft.b.trim() && (
        <label>
          Chọn dòng chứa
          <select
            value={draft.relation}
            onChange={e => set('relation', e.target.value as ResearchQuery['relation'])}
          >
            <option value="either">A hoặc B</option>
            <option value="both">Cả A và B</option>
            <option value="a-only">Chỉ A</option>
            <option value="b-only">Chỉ B</option>
          </select>
        </label>
      )}
      <details className="research-filters">
        <summary>Điều kiện tìm</summary>
        <div>
          <label>
            Dấu tiếng Việt
            <select
              value={draft.accents}
              onChange={e => set('accents', e.target.value as ResearchQuery['accents'])}
            >
              <option value="exact">Giữ nguyên dấu</option>
              <option value="loose">Bỏ qua dấu</option>
            </select>
          </label>
          <label>
            Kiểu khớp
            <select
              value={draft.match}
              onChange={e => set('match', e.target.value as ResearchQuery['match'])}
            >
              <option value="phrase">Nguyên cụm tiếng</option>
              <option value="prefix">Cho phép viết tắt phần cuối tiếng cuối</option>
            </select>
          </label>
          <label>
            Vị trí cụm
            <select
              value={draft.position}
              onChange={e => set('position', e.target.value as ResearchQuery['position'])}
            >
              <option value="any">Bất kỳ</option>
              <option value="start">Đầu dòng</option>
              <option value="end">Cuối dòng</option>
            </select>
          </label>
          <label>
            Độ dài dòng
            <select
              value={draft.length}
              onChange={e => set('length', e.target.value as ResearchQuery['length'])}
            >
              <option value="all">Mọi độ dài</option>
              <option value="6">Sáu tiếng</option>
              <option value="8">Tám tiếng</option>
              <option value="other">Độ dài khác</option>
            </select>
          </label>
          <label>
            Loại dòng có nguyên cụm
            <input
              maxLength={100}
              value={draft.exclude}
              onChange={e => set('exclude', e.target.value)}
            />
          </label>
          <div className="research-range">
            <label>
              Từ dòng
              <input
                inputMode="numeric"
                maxLength={6}
                value={draft.from}
                placeholder={String(verses[0].id)}
                onChange={e => set('from', e.target.value)}
              />
            </label>
            <label>
              Đến dòng
              <input
                inputMode="numeric"
                maxLength={6}
                value={draft.to}
                placeholder={String(verses[verses.length - 1].id)}
                onChange={e => set('to', e.target.value)}
              />
            </label>
          </div>
        </div>
      </details>
      {issue && <p role="alert">{issue}</p>}
      <Button type="submit">Tra trong bản văn</Button>
    </form>
  )
}
