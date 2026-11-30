'use client'

import { Button } from '@/components/ui/button'
import {
  duration,
  program,
  scopedCues,
  type CueSheet,
  type Scope,
  type Step,
} from '@/lib/recitation'
import { useState } from 'react'

type Props = {
  sheet: CueSheet
  change: (fn: (sheet: CueSheet) => CueSheet) => void
  ready: boolean
  start: (steps: Step[]) => void
}
export function RunSettings({ sheet, change, ready, start }: Props) {
  const [scope, setScope] = useState<Scope>('all')
  const [pickup, setPickup] = useState(0)
  const cues = scopedCues(sheet, scope)
  const selected = cues.some(c => c.id === pickup) ? pickup : 0
  const steps = program(sheet, cues, selected)
  function set<K extends keyof CueSheet>(key: K, value: CueSheet[K]) {
    change(s => ({ ...s, [key]: value }))
  }
  return (
    <fieldset disabled={!ready} className="rec-card rec-settings">
      <legend>Thiết lập lượt tập</legend>
      <label>
        Phần biểu diễn
        <select
          value={scope}
          onChange={e => {
            setScope(e.target.value as Scope)
            setPickup(0)
          }}
        >
          <option value="all">Toàn kịch bản</option>
          <option value="a">Riêng giọng A</option>
          <option value="b">Riêng giọng B</option>
          <option value="hard">Các dòng khó</option>
        </select>
      </label>
      <label>
        Bắt đầu từ
        <select value={selected} onChange={e => setPickup(Number(e.target.value))}>
          <option value={0}>Đầu phần đã chọn</option>
          {cues.map(c => (
            <option key={c.id} value={c.id}>
              Dòng {c.id}
            </option>
          ))}
        </select>
      </label>
      <label>
        Nhịp mục tiêu · {sheet.pace} tiếng/phút
        <input
          type="range"
          min="40"
          max="240"
          step="5"
          value={sheet.pace}
          onChange={e => set('pace', Number(e.target.value))}
        />
      </label>
      <label>
        Chuyển dòng
        <select
          value={sheet.auto ? 'auto' : 'manual'}
          onChange={e => set('auto', e.target.value === 'auto')}
        >
          <option value="manual">Tự bấm khi đọc xong</option>
          <option value="auto">Tự động theo nhịp</option>
        </select>
      </label>
      <label>
        Đếm ngược trước khi đọc
        <select value={sheet.countIn} onChange={e => set('countIn', Number(e.target.value))}>
          {[0, 3, 5, 10].map(n => (
            <option key={n} value={n}>
              {n} giây
            </option>
          ))}
        </select>
      </label>
      <label>
        Số vòng tập
        <select value={sheet.passes} onChange={e => set('passes', Number(e.target.value))}>
          {[1, 2, 3].map(n => (
            <option key={n} value={n}>
              {n} vòng
            </option>
          ))}
        </select>
      </label>
      {steps.length ? (
        <p>
          {steps.length} lượt dòng · Dự kiến{' '}
          {duration(steps.reduce((total, s) => total + s.target, 0) + sheet.countIn * 1000)}
        </p>
      ) : (
        <p>Chưa có dòng cho phần biểu diễn này.</p>
      )}
      <Button disabled={!steps.length} onClick={() => start(steps)}>
        Bắt đầu tập
      </Button>
    </fieldset>
  )
}
