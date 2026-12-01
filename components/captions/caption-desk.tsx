'use client'
import { useMemo, useRef, useState } from 'react'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import {
  CAPTION_FILE_LIMIT,
  captionSource,
  createCaptions,
  cueText,
  parseCaptionProject,
  sameTimings,
  timestamp,
  type CaptionProject,
} from '@/lib/captions'
import {
  importSubtitles,
  subtitleName,
  subtitles,
  type SubtitleFormat,
} from '@/lib/captions-exchange'
import type { ReadingRange } from '@/lib/reading-room'
import { AudioPreview } from './audio-preview'
import { CueEditor } from './cue-editor'

export function CaptionEntry() {
  const range = useSuggestedExcerpt() ?? { start: 1, end: 2 }
  return <CaptionDesk key={range.start + '/' + range.end} range={range} />
}
function CaptionDesk({ range }: { range: ReadingRange }) {
  const [project, setProject] = useState(() => createCaptions(range)!)
  const revision = useRef(0)
  const [undo, setUndo] = useState<CaptionProject[]>([])
  const [redo, setRedo] = useState<CaptionProject[]>([])
  const [index, setIndex] = useState(0)
  const [message, setMessage] = useState('')
  const cursor = useRef(0)
  const [importing, setImporting] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const source = useMemo(() => captionSource(project.range), [project.range])
  const cue = project.cues[index]
  function replace(next: CaptionProject, selected: number) {
    revision.current++
    setProject(next)
    setIndex(Math.min(selected, next.cues.length - 1))
    setMessage('')
  }
  function apply(next: CaptionProject, selected: number) {
    if (sameTimings(next, project)) return
    setUndo(p => [...p.slice(-29), project])
    setRedo([])
    replace(next, selected)
  }
  function travel(back: boolean) {
    const stack = back ? undo : redo
    const next = stack.at(-1)
    if (!next) return
    if (back) {
      setUndo(stack.slice(0, -1))
      setRedo([...redo, project])
    } else {
      setRedo(stack.slice(0, -1))
      setUndo([...undo, project])
    }
    replace(next, index)
  }
  function clock() {
    return audio.current && Number.isFinite(audio.current.duration)
      ? Math.round(audio.current.currentTime * 1000)
      : cursor.current
  }
  async function loadFile(file: File | undefined, backup: boolean) {
    if (!file) return
    if (file.size > CAPTION_FILE_LIMIT) {
      setMessage('Tệp lớn hơn giới hạn 256 KiB.')
      return
    }
    const started = revision.current
    setImporting(true)
    try {
      const text = await file.text()
      if (started !== revision.current) {
        setMessage('Bản đang sửa đã đổi. Hãy chọn lại tệp.')
        return
      }
      let next = null
      if (backup) {
        next = parseCaptionProject(JSON.parse(text))
        if (!next) {
          setMessage('Tệp dự án không đúng cấu trúc hoặc không khớp nguồn.')
          return
        }
      } else {
        const result = importSubtitles(text, project)
        if (!result.project) {
          setMessage(result.error)
          return
        }
        next = result.project
      }
      apply(next, 0)
      setMessage('Đã mở tệp với lời thơ khớp bản văn.')
    } catch {
      setMessage('Không đọc được tệp. Hãy kiểm tra nội dung và định dạng.')
    } finally {
      setImporting(false)
    }
  }
  function exportFile(format: SubtitleFormat) {
    downloadText(
      subtitles(project, format),
      subtitleName(project, format),
      format === 'vtt' ? 'text/vtt;charset=utf-8' : 'application/x-subrip;charset=utf-8'
    )
  }
  return (
    <fieldset
      className="cap-desk"
      disabled={importing}
      aria-busy={importing}
      aria-label="Bàn biên tập phụ đề"
    >
      <details className="cap-card">
        <summary>Dựng phụ đề từ đoạn thơ</summary>
        <form
          className="cap-group"
          key={project.range.start + '/' + project.range.end}
          onSubmit={e => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const next = createCaptions(
              { start: Number(data.get('from')), end: Number(data.get('to')) },
              Number(data.get('pace')),
              Number(data.get('lines'))
            )
            if (!next) {
              setMessage('Chọn 1–40 dòng theo thứ tự bản nhập và nhịp từ 0,1 đến 5 giây mỗi tiếng.')
              return
            }
            apply(next, 0)
            setMessage('Đã dựng lại các thẻ từ đoạn đã chọn.')
          }}
        >
          <div className="cap-fields">
            <label>
              Từ dòng
              <input type="number" name="from" defaultValue={project.range.start} required />
            </label>
            <label>
              Đến dòng
              <input type="number" name="to" defaultValue={project.range.end} required />
            </label>
            <label>
              Dòng mỗi thẻ
              <select name="lines" defaultValue="1">
                <option value="1">Một dòng</option>
                <option value="2">Hai dòng liên tiếp</option>
              </select>
            </label>
            <label>
              Giây mỗi tiếng
              <input
                type="number"
                name="pace"
                min="0.1"
                max="5"
                step="0.1"
                defaultValue="0.5"
                required
              />
            </label>
          </div>
          <div>
            <button className="button primary">Dựng lại phụ đề</button>
          </div>
        </form>
      </details>
      <div className="cap-row">
        <button className="button secondary" disabled={!undo.length} onClick={() => travel(true)}>
          Hoàn tác
        </button>
        <button className="button secondary" disabled={!redo.length} onClick={() => travel(false)}>
          Làm lại
        </button>
      </div>
      <section className="cap-card">
        <h2>Bảng thời gian</h2>
        <p>
          Nguyễn Du, Truyện Kiều · dòng {project.range.start}–{project.range.end} theo bản văn trong
          ứng dụng · {project.cues.length} thẻ.
        </p>
        <label>
          Thẻ đang sửa
          <select value={index} onChange={e => setIndex(Number(e.target.value))}>
            {project.cues.map((c, i) => (
              <option value={i} key={i}>
                {i + 1} · {timestamp(c.start)} ·{' '}
                {cueText(source, project.cues[i - 1]?.until ?? 0, c.until)}
              </option>
            ))}
          </select>
        </label>
      </section>
      <div className="cap-columns">
        <CueEditor
          key={revision.current + '/' + index + '/' + cue.start + '/' + cue.end}
          project={project}
          source={source}
          index={index}
          clock={clock}
          apply={apply}
        />
        <AudioPreview
          project={project}
          source={source}
          index={index}
          audio={audio}
          cursor={cursor}
        />
      </div>
      <section className="cap-card">
        <h2>Trao đổi phụ đề</h2>
        <p>
          Bản chỉnh sửa được giữ trong phiên này. Tải dự án để mở lại toàn bộ mốc và khoảng dòng. Âm
          thanh chỉ dùng trên thiết bị.
        </p>
        <div className="cap-row">
          <button className="button secondary" onClick={() => exportFile('srt')}>
            Tải phụ đề SRT
          </button>
          <button className="button secondary" onClick={() => exportFile('vtt')}>
            Tải phụ đề WebVTT
          </button>
          <button
            className="button secondary"
            onClick={() =>
              downloadText(
                JSON.stringify(project, null, 2),
                subtitleName(project, 'json'),
                'application/json'
              )
            }
          >
            Tải dự án JSON
          </button>
        </div>
        <label>
          Nhập thời gian từ SRT hoặc WebVTT
          <input
            type="file"
            accept=".srt,.vtt"
            disabled={importing}
            onChange={e => {
              void loadFile(e.target.files?.[0], false)
              e.target.value = ''
            }}
          />
        </label>
        <p className="cap-note">
          Chọn đúng đoạn thơ trước khi nhập. Tệp thuần văn bản phải phủ đủ lời thơ theo thứ tự. Có
          thể chia lại thẻ; các mốc dùng giờ, phút, giây và ba chữ số mili giây.
        </p>
        <label>
          Khôi phục dự án JSON
          <input
            type="file"
            accept=".json"
            disabled={importing}
            onChange={e => {
              void loadFile(e.target.files?.[0], true)
              e.target.value = ''
            }}
          />
        </label>
      </section>
      {message && (
        <p className="cap-result" role="status">
          {message}
        </p>
      )}
    </fieldset>
  )
}
