'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  activities,
  activityIds,
  moveStep,
  pathUrl,
  studyPresets,
  type Activity,
  type StudyPath,
} from '@/lib/study-path'
import { excerpt, MAX_EXCERPT_LINES } from '@/lib/reading-room'
import { verses } from '@/lib/kieu'

export function PathBuilder({ initial }: { initial: StudyPath }) {
  const [from, setFrom] = useState(String(initial.start))
  const [to, setTo] = useState(String(initial.end))
  const [steps, setSteps] = useState<Activity[]>(initial.steps)
  const [choice, setChoice] = useState<Activity | ''>('')
  const draft = { start: Number(from), end: Number(to), steps }
  const rangeOK = /^\d+$/.test(from) && /^\d+$/.test(to) && excerpt(draft).length > 0
  return (
    <details className="path-builder">
      <summary>Soạn lộ trình</summary>
      <div className="path-controls">
        <div className="path-columns">
          <label>
            Dòng đầu
            <input
              type="number"
              min="1"
              max={verses.at(-1)?.id}
              value={from}
              onChange={e => setFrom(e.target.value)}
            />
          </label>
          <label>
            Dòng cuối
            <input
              type="number"
              min="1"
              max={verses.at(-1)?.id}
              value={to}
              onChange={e => setTo(e.target.value)}
            />
          </label>
        </div>
        {!rangeOK && (
          <p role="status">
            Chọn từ 1 đến {MAX_EXCERPT_LINES} dòng liên tiếp theo thứ tự của bản văn.
          </p>
        )}
        <div className="path-buttons" role="group" aria-label="Chọn trình tự mẫu">
          <span>Trình tự mẫu</span>
          <button className="button secondary" onClick={() => setSteps(studyPresets.sound)}>
            Âm điệu
          </button>
          <button className="button secondary" onClick={() => setSteps(studyPresets.meaning)}>
            Giải nghĩa
          </button>
          <button className="button secondary" onClick={() => setSteps(studyPresets.argument)}>
            Nghị luận
          </button>
          <button className="button secondary" onClick={() => setSteps(studyPresets.performance)}>
            Ngâm và ôn lại
          </button>
          <button className="button secondary" onClick={() => setSteps(studyPresets.motif)}>
            Theo dấu hình ảnh
          </button>
        </div>
        <ol className="path-edit-list">
          {steps.map((id, index) => (
            <li key={id}>
              <span>{activities[id][0]}</span>
              <div className="path-buttons">
                <button
                  className="text-button"
                  aria-label={'Đưa lên: ' + activities[id][0]}
                  disabled={!index}
                  onClick={() => setSteps(moveStep(steps, index, -1))}
                >
                  Lên
                </button>
                <button
                  className="text-button"
                  aria-label={'Đưa xuống: ' + activities[id][0]}
                  disabled={index === steps.length - 1}
                  onClick={() => setSteps(moveStep(steps, index, 1))}
                >
                  Xuống
                </button>
                <button
                  className="text-button"
                  aria-label={'Bỏ bước: ' + activities[id][0]}
                  onClick={() => setSteps(steps.filter(item => item !== id))}
                >
                  Bỏ
                </button>
              </div>
            </li>
          ))}
        </ol>
        {steps.length < activityIds.length && (
          <div className="path-buttons">
            <label>
              Hoạt động bổ sung
              <select
                value={steps.includes(choice as Activity) ? '' : choice}
                onChange={e => setChoice(e.target.value as Activity | '')}
              >
                <option value="">Chọn hoạt động</option>
                {activityIds
                  .filter(id => !steps.includes(id))
                  .map(id => (
                    <option key={id} value={id}>
                      {activities[id][0]}
                    </option>
                  ))}
              </select>
            </label>
            <button
              className="button secondary"
              disabled={!choice || steps.includes(choice)}
              onClick={() => {
                if (choice && !steps.includes(choice)) setSteps([...steps, choice])
                setChoice('')
              }}
            >
              Thêm bước
            </button>
          </div>
        )}
        {rangeOK && steps.length > 0 && pathUrl(draft) === pathUrl(initial) ? (
          <p className="muted small">Phiếu bên dưới đang dùng trình tự này.</p>
        ) : rangeOK && steps.length > 0 ? (
          <Link className="button primary" href={pathUrl(draft)}>
            Mở lộ trình đã soạn
          </Link>
        ) : (
          !steps.length && <p role="status">Thêm ít nhất một hoạt động để mở lộ trình.</p>
        )}
      </div>
    </details>
  )
}
