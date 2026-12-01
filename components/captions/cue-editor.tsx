import { useState } from 'react'
import {
  cueText,
  joinCues,
  readTimestamp,
  shiftCues,
  splitCue,
  timestamp,
  updateTime,
  type CaptionProject,
  type CaptionSource,
} from '@/lib/captions'
import Link from 'next/link'

type Props = {
  project: CaptionProject
  source: CaptionSource
  index: number
  clock: () => number
  apply: (next: CaptionProject, index: number) => void
}
export function CueEditor({ project, source, index, clock, apply }: Props) {
  const cue = project.cues[index]
  const first = project.cues[index - 1]?.until ?? 0
  const count = cue.until - first
  const firstLine = source.tokens[first].line
  const lastLine = source.tokens[cue.until - 1].line
  const [start, setStart] = useState(timestamp(cue.start))
  const [end, setEnd] = useState(timestamp(cue.end))
  const [words, setWords] = useState(Math.max(1, Math.floor(count / 2)))
  const [delta, setDelta] = useState('500')
  const [side, setSide] = useState('tail')
  const [error, setError] = useState('')
  function commit(next: CaptionProject | null, message: string) {
    if (next) {
      setError('')
      apply(next, index)
    } else setError(message)
  }
  function setTimes(s: number | null, e: number | null) {
    commit(
      s === null || e === null ? null : updateTime(project, index, s, e),
      'Mốc thời gian phải đúng dạng, có thời lượng dương và nằm giữa hai thẻ liền kề.'
    )
  }
  return (
    <section className="cap-card">
      <h2>Biên tập thẻ {index + 1}</h2>
      <blockquote className="cap-preview">{cueText(source, first, cue.until)}</blockquote>
      <p>
        <Link href={`/reading-room?from=${firstLine}&to=${lastLine}&at=${firstLine}`}>
          Dòng {firstLine}
          {lastLine !== firstLine ? '–' + lastLine : ''} trong phòng đọc
        </Link>{' '}
        · {count} tiếng · {timestamp(cue.end - cue.start)}
      </p>
      <form
        className="cap-group"
        onSubmit={e => {
          e.preventDefault()
          setTimes(readTimestamp(start), readTimestamp(end))
        }}
      >
        <div className="cap-fields">
          <label>
            Mốc vào
            <input value={start} onChange={e => setStart(e.target.value)} required maxLength={12} />
          </label>
          <label>
            Mốc ra
            <input value={end} onChange={e => setEnd(e.target.value)} required maxLength={12} />
          </label>
        </div>
        <p className="cap-note">Dùng giờ:phút:giây.mili giây, ví dụ 00:01:02.500.</p>
        <div className="cap-row">
          <button className="button primary">Áp dụng hai mốc</button>
          <button
            type="button"
            className="button secondary"
            onClick={() => setTimes(clock(), cue.end)}
          >
            Chốt vị trí làm mốc vào
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => setTimes(cue.start, clock())}
          >
            Chốt vị trí làm mốc ra
          </button>
        </div>
      </form>
      <div className="cap-row">
        {index > 0 && (
          <button
            className="button secondary"
            disabled={cue.start === project.cues[index - 1].end}
            onClick={() => setTimes(project.cues[index - 1].end, cue.end)}
          >
            Lấp khoảng trống trước thẻ
          </button>
        )}
        <button
          className="button secondary"
          disabled={!project.cues[index + 1]}
          onClick={() => commit(joinCues(project, index), 'Cần một thẻ tiếp theo.')}
        >
          Ghép với thẻ sau
        </button>
      </div>
      {count > 1 && (
        <details>
          <summary>Chia thẻ theo tiếng</summary>
          <label>
            Tách sau tiếng
            <select value={words} onChange={e => setWords(Number(e.target.value))}>
              {source.tokens.slice(first, cue.until - 1).map((t, i) => (
                <option value={i + 1} key={i}>
                  {i + 1} · {t.word}
                </option>
              ))}
            </select>
          </label>
          <button
            className="button secondary"
            onClick={() =>
              commit(splitCue(project, index, words), 'Cần ít nhất hai mili giây để chia thẻ.')
            }
          >
            Tách thành hai thẻ
          </button>
        </details>
      )}
      <details>
        <summary>Dời hàng loạt</summary>
        <form
          className="cap-group"
          onSubmit={e => {
            e.preventDefault()
            commit(
              shiftCues(project, side === 'all' ? 0 : index, Number(delta)),
              'Độ dời phải là số nguyên và không làm thẻ chồng nhau hoặc vượt giới hạn giờ.'
            )
          }}
        >
          <label>
            Phạm vi dời
            <select value={side} onChange={e => setSide(e.target.value)}>
              <option value="tail">Từ thẻ đang chọn về sau</option>
              <option value="all">Toàn bộ phụ đề</option>
            </select>
          </label>
          <label>
            Độ dời (mili giây)
            <input
              required
              type="number"
              step={1}
              value={delta}
              onChange={e => setDelta(e.target.value)}
            />
          </label>
          <button className="button secondary">Dời mốc thời gian</button>
        </form>
      </details>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
