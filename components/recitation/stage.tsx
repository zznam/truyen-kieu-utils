'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  act,
  tick,
  duration,
  source,
  syllables,
  type Action,
  type Cue,
  type Run,
} from '@/lib/recitation'

function BeatLine({ cue, beat }: { cue: Cue; beat: number }) {
  const pieces = source(cue.id)
    .text.normalize('NFC')
    .split(/(\p{L}+)/gu)
  let word = 0
  return (
    <p className="rec-verse">
      {pieces.map((piece, i) => {
        if (i % 2 === 0) return piece
        word++
        return (
          <span key={i}>
            <span className={word === beat ? 'rec-current-beat' : undefined}>{piece}</span>
            {word === cue.breath && (
              <span className="rec-breath" aria-label=" lấy hơi ">
                {' '}
                /{' '}
              </span>
            )}
          </span>
        )
      })}
    </p>
  )
}
function Stage({ run, dispatch }: { run: Run; dispatch: (action: Action) => void }) {
  const [mirror, setMirror] = useState(false)
  const [peek, setPeek] = useState(true)
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    stage.current?.focus()
  }, [])
  const step = run.steps[run.splits.length]
  if (!step) return null
  const { cue, target } = step
  const next = run.steps[run.splits.length + 1]
  const speaking = target - cue.hold * 1000
  const beat = 1 + Math.floor((run.elapsed / speaking) * syllables(cue.id))
  const holding = cue.hold > 0 && run.elapsed >= speaking && run.elapsed < target
  return (
    <section className="rec-stage rec-card">
      <h2>Máy nhắc lời</h2>
      <div
        ref={stage}
        className="rec-screen"
        tabIndex={0}
        aria-label="Màn nhắc lời. Phím cách để tạm dừng hoặc tiếp tục, mũi tên phải để chuyển dòng."
        onKeyDown={e => {
          if (e.target !== e.currentTarget || e.repeat) return
          if (e.key === ' ') {
            e.preventDefault()
            dispatch(run.paused ? 'resume' : 'pause')
          }
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            dispatch('next')
          }
        }}
      >
        <div className={mirror ? 'rec-mirror' : ''}>
          {run.phase === 'lead' ? (
            <>
              <h3>Chuẩn bị</h3>
              <p className="rec-count">{Math.ceil(run.leadLeft / 1000)}</p>
            </>
          ) : (
            <>
              <div className="rec-stage-info">
                <span>
                  Vòng {step.pass} · Dòng {cue.id} · Giọng {cue.voice.toUpperCase()}
                </span>
                <span>
                  {run.splits.length + 1} / {run.steps.length}
                </span>
              </div>
              {cue.note && <p className="rec-stage-note">{cue.note}</p>}
              <BeatLine cue={cue} beat={beat} />
              <div className="rec-meter">
                <progress
                  aria-label="Thời gian mục tiêu của dòng"
                  max={target}
                  value={Math.min(target, run.elapsed)}
                />
                <span>
                  {duration(run.elapsed)} / {duration(target)}
                </span>
              </div>
              {holding && (
                <p className="rec-stage-note">Ngân cuối dòng · {duration(target - run.elapsed)}</p>
              )}
              {peek && next && (
                <p className="rec-next">
                  Tiếp theo · Giọng {next.cue.voice.toUpperCase()}
                  <br />
                  {source(next.cue.id).text}
                </p>
              )}
            </>
          )}
        </div>
      </div>
      <p role="status">
        {run.paused
          ? 'Đang tạm dừng'
          : run.phase === 'lead'
            ? 'Đang đếm ngược'
            : 'Đang tập dòng ' + cue.id}
      </p>
      <div className="rec-inline">
        <Button onClick={() => dispatch(run.paused ? 'resume' : 'pause')}>
          {run.paused ? 'Tiếp tục tập' : 'Tạm dừng'}
        </Button>
        <Button
          variant="outline"
          disabled={run.phase !== 'cue' || run.paused}
          onClick={() => dispatch('next')}
        >
          {next ? 'Xong dòng này' : 'Xong dòng cuối'}
        </Button>
        <Button
          variant="outline"
          disabled={run.phase !== 'cue' || run.paused}
          onClick={() => dispatch('restart')}
        >
          Đọc lại từ đầu dòng
        </Button>
        <Button
          variant="outline"
          aria-pressed={run.hard}
          disabled={run.phase !== 'cue' || run.paused}
          onClick={() => dispatch('flag')}
        >
          Dòng khó trong lượt này
        </Button>
      </div>
      <div className="rec-inline">
        <label className="rec-check">
          <input type="checkbox" checked={mirror} onChange={e => setMirror(e.target.checked)} />
          Lật gương cho máy nhắc
        </label>
        <label className="rec-check">
          <input type="checkbox" checked={peek} onChange={e => setPeek(e.target.checked)} />
          Xem trước dòng kế
        </label>
        <Button variant="ghost" onClick={() => dispatch('finish')}>
          Kết thúc sớm
        </Button>
      </div>
    </section>
  )
}

export function RehearsalSession({
  initial,
  onFinish,
}: {
  initial: Run
  onFinish: (completed: Run) => void
}) {
  const [run, setRun] = useState(initial)
  const running = !run.paused && run.phase !== 'done'
  useEffect(() => {
    if (!running) return
    function clock() {
      const at = performance.now()
      setRun(r => tick(r, at))
    }
    function hide() {
      if (document.hidden) {
        const at = performance.now()
        setRun(r => act(r, 'pause', at))
      }
    }
    const timer = window.setInterval(clock, 100)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [running])
  useEffect(() => {
    if (run.phase === 'done') onFinish(run)
  }, [run, onFinish])
  function dispatch(action: Action) {
    const at = performance.now()
    setRun(r => act(r, action, at))
  }
  return <Stage run={run} dispatch={dispatch} />
}
