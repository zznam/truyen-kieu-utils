'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  beginRun,
  cueFor,
  duration,
  emptyRecitation,
  finishReport,
  parseRecitation,
  program,
  RECITATION_KEY,
  recordReport,
  runStats,
  type CueSheet,
  type Report,
  type Run,
  type Step,
} from '@/lib/recitation'
import { CueEditor } from './cue-editor'
import { RunSettings } from './run-settings'
import { RehearsalSession } from './stage'
import { ReportPanel } from './report-panel'

export function RecitationDesk() {
  const { state, update, ready, storageAvailable } = useLocalStore(
    RECITATION_KEY,
    emptyRecitation,
    parseRecitation
  )
  const [run, setRun] = useState<Run | null>(null)
  const [review, setReview] = useState<Report | null>(null)
  const finish = useCallback(
    (completed: Run) => {
      const report = finishReport(completed, new Date().toISOString())
      update(previous => recordReport(previous, report))
      setReview(report)
      setRun(null)
    },
    [update]
  )
  function change(fn: (sheet: CueSheet) => CueSheet) {
    update(s => ({ ...s, sheet: fn(s.sheet) }))
  }
  function start(steps: Step[]) {
    if (!steps.length) return
    setReview(null)
    setRun(beginRun(state.sheet, steps, crypto.randomUUID(), performance.now()))
  }
  return (
    <div className="shell page-content recitation-desk">
      <header className="page-heading">
        <h1>Sân tập ngâm Kiều</h1>
        <p>Chia vai, đặt nhịp rồi đọc Truyện Kiều của Nguyễn Du theo máy nhắc lời.</p>
        <Link className="text-link" href="/adaptation">
          Viết kịch bản chuyển thể ↗
        </Link>
      </header>
      {ready && !storageAvailable && (
        <p role="status">
          Kịch bản và buổi tập được giữ trong phiên này. Bạn có thể xuất chúng trước khi rời trang.
        </p>
      )}
      {run ? (
        <RehearsalSession initial={run} onFinish={finish} />
      ) : review ? (
        <ReportPanel
          report={review}
          history={state.history}
          close={() => setReview(null)}
          rehearse={ids =>
            start(
              program(
                { ...state.sheet, passes: 1 },
                ids.map(id => state.sheet.cues.find(c => c.id === id) ?? cueFor(id))
              )
            )
          }
        />
      ) : null}
      <div hidden={!!run || !!review}>
        <div className="rec-layout">
          <RunSettings sheet={state.sheet} change={change} ready={ready} start={start} />
          <CueEditor sheet={state.sheet} change={change} ready={ready} />
        </div>
        <section className="rec-card rec-history">
          <h2>Các buổi tập gần đây</h2>
          {!state.history.length ? (
            <p>Báo cáo của các buổi tập sẽ xuất hiện tại đây.</p>
          ) : (
            <ul>
              {state.history.map(report => (
                <li key={report.id}>
                  <Button variant="outline" onClick={() => setReview(report)}>
                    {report.title || 'Buổi tập'} · {new Date(report.date).toLocaleString('vi')}
                  </Button>
                  <span>
                    {runStats(report).complete}/{report.planned} lượt dòng ·{' '}
                    {duration(runStats(report).actual)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
