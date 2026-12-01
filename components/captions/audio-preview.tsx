import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  activeCue,
  cueText,
  timestamp,
  type CaptionProject,
  type CaptionSource,
} from '@/lib/captions'

type Props = {
  project: CaptionProject
  source: CaptionSource
  index: number
  audio: RefObject<HTMLAudioElement | null>
  cursor: RefObject<number>
}
export function AudioPreview({ project, source, index, audio, cursor }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [duration, setDuration] = useState(0)
  const [rate, setRate] = useState(1)
  const [error, setError] = useState('')
  const [playhead, setPlayhead] = useState(0)
  const lastPaint = useRef(0)
  const audition = useRef<{ end: number } | null>(null)
  const frame = useRef<number | null>(null)
  useEffect(() => {
    if (!file) {
      setUrl('')
      return
    }
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    []
  )
  // Editing or replacing the timed source invalidates any old audition boundary.
  useEffect(() => {
    audition.current = null
    audio.current?.pause()
  }, [project, audio, index])
  useEffect(() => {
    function visibilityChanged() {
      if (document.hidden && audition.current) {
        audition.current = null
        audio.current?.pause()
      }
    }
    document.addEventListener('visibilitychange', visibilityChanged)
    return () => document.removeEventListener('visibilitychange', visibilityChanged)
  }, [audio])
  function display(ms: number, force = false) {
    cursor.current = ms
    // Paint the timestamp at a readable cadence, but render every observed cue boundary.
    if (
      force ||
      Math.abs(ms - lastPaint.current) >= 80 ||
      activeCue(project, ms) !== activeCue(project, lastPaint.current)
    ) {
      lastPaint.current = ms
      setPlayhead(ms)
    }
  }
  function seek(ms: number) {
    const el = audio.current
    if (el && Number.isFinite(el.duration)) {
      el.currentTime = Math.min(ms / 1000, el.duration)
      display(Math.round(el.currentTime * 1000), true)
    } else display(ms, true)
  }
  function updateFromAudio(el: HTMLAudioElement, force = false) {
    const time = Math.round(el.currentTime * 1000)
    if (audition.current && time >= audition.current.end) {
      const end = audition.current.end
      audition.current = null
      el.pause()
      el.currentTime = end / 1000
      display(end, true)
      return
    }
    display(time, force)
  }
  function tick() {
    const el = audio.current
    if (!el || el.paused) return
    updateFromAudio(el)
    if (!el.paused) frame.current = requestAnimationFrame(tick)
  }
  const selected = project.cues[index]
  const active = activeCue(project, playhead)
  const final = project.cues[project.cues.length - 1].end
  const max = duration || Math.max(final, playhead)
  function load(next: File | null) {
    audition.current = null
    audio.current?.pause()
    setFile(next)
    setDuration(0)
    display(0, true)
    setError('')
  }
  return (
    <section className="cap-card">
      <h2>Bàn nghe</h2>
      <label>
        Bản ngâm trên thiết bị
        <input
          type="file"
          accept="audio/*"
          onChange={e => {
            load(e.target.files?.[0] ?? null)
            e.target.value = ''
          }}
        />
      </label>
      {url && (
        <>
          <div className="cap-row">
            <span>{file?.name}</span>
            <button className="button secondary" onClick={() => load(null)}>
              Gỡ âm thanh
            </button>
          </div>
          <audio
            ref={audio}
            src={url}
            controls
            preload="metadata"
            onLoadedMetadata={e => {
              const el = e.currentTarget
              setDuration(Number.isFinite(el.duration) ? Math.round(el.duration * 1000) : 0)
              el.playbackRate = rate
            }}
            onTimeUpdate={e => updateFromAudio(e.currentTarget, true)}
            onPlay={() => {
              if (frame.current !== null) cancelAnimationFrame(frame.current)
              tick()
            }}
            onPause={e => {
              if (!e.currentTarget.paused) return
              audition.current = null
              if (frame.current !== null) cancelAnimationFrame(frame.current)
            }}
            onError={() => setError('Trình duyệt không đọc được tệp âm thanh này.')}
          />
          <label>
            Tốc độ nghe
            <select
              value={rate}
              onChange={e => {
                const n = Number(e.target.value)
                setRate(n)
                if (audio.current) audio.current.playbackRate = n
              }}
            >
              {[0.5, 0.75, 1, 1.25, 1.5].map(n => (
                <option key={n} value={n}>
                  {n.toLocaleString('vi')} lần
                </option>
              ))}
            </select>
          </label>
          {duration > 0 && final > duration && (
            <p role="status">Phụ đề kết thúc sau âm thanh {timestamp(final - duration)}.</p>
          )}
        </>
      )}
      <label>
        Vị trí xem trước · {timestamp(playhead)}
        <input
          aria-label="Vị trí xem trước"
          type="range"
          min="0"
          max={max}
          step="1"
          value={Math.min(playhead, max)}
          onChange={e => {
            audition.current = null
            seek(Number(e.target.value))
          }}
        />
      </label>
      <blockquote className="cap-preview" aria-label="Phụ đề tại vị trí xem trước">
        {active < 0
          ? 'Khoảng trống phụ đề'
          : cueText(source, project.cues[active - 1]?.until ?? 0, project.cues[active].until)}
      </blockquote>
      <div className="cap-row">
        <button
          className="button secondary"
          onClick={() => {
            audition.current = null
            seek(selected.start)
          }}
        >
          Đến đầu thẻ
        </button>
        <button
          className="button secondary"
          onClick={() => {
            audition.current = null
            seek(selected.end)
          }}
        >
          Đến cuối thẻ
        </button>
        {url && (
          <button
            className="button primary"
            disabled={!duration || selected.start >= duration}
            onClick={async () => {
              const el = audio.current
              if (!el) return
              seek(selected.start)
              const attempt = { end: Math.min(selected.end, duration) }
              audition.current = attempt
              try {
                await el.play()
              } catch (err) {
                if (audio.current !== el || audition.current !== attempt) return
                audition.current = null
                if (!(err instanceof DOMException && err.name === 'AbortError'))
                  setError('Không phát được bản ngâm.')
              }
            }}
          >
            Nghe riêng thẻ
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
