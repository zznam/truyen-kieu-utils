'use client'

import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import { comparable, duration, reportText, runStats, source, type Report } from '@/lib/recitation'

export function ReportPanel({
  report,
  history,
  rehearse,
  close,
}: {
  report: Report
  history: Report[]
  rehearse: (ids: number[]) => void
  close: () => void
}) {
  const stats = runStats(report)
  const index = history.findIndex(item => item.id === report.id)
  const previous = history.slice(index + 1).find(item => comparable(report, item))
  const tough = report.splits.filter(s => s.hard || s.retries > 0 || !s.complete)
  const rerun = (rows: typeof tough) => rehearse([...new Set(rows.map(s => s.id))])
  const signed = (n: number) => (n > 0 ? '+' : '') + duration(n)
  return (
    <section className="rec-card rec-report">
      <h2>Báo cáo buổi tập</h2>
      <p>
        {report.title} · {new Date(report.date).toLocaleString('vi')} ·{' '}
        {report.auto ? 'Tự động' : 'Tự chuyển dòng'}
      </p>
      <p>
        {report.auto
          ? 'Thời gian theo lịch chuyển dòng của máy nhắc.'
          : 'Thời gian đo từ khi dòng hiện đến khi bạn bấm chuyển.'}
      </p>
      <dl className="rec-stats">
        <div>
          <dt>Đã đọc xong</dt>
          <dd>
            {stats.complete} / {report.planned} lượt dòng
          </dd>
        </div>
        <div>
          <dt>Thời gian tập, kể cả đọc lại</dt>
          <dd>{duration(stats.actual)}</dd>
        </div>
        <div>
          <dt>Chênh lệch ở các dòng đã xong</dt>
          <dd>{signed(stats.delta)}</dd>
        </div>
        <div>
          <dt>Tốc độ ở các dòng đã xong, kể cả ngân</dt>
          <dd>{stats.pace === null ? 'Chưa đo được' : stats.pace + ' tiếng/phút'}</dd>
        </div>
      </dl>
      <p>
        {stats.retries} lần đọc lại · {stats.offPace.length} lượt dòng lệch quá 20% thời gian mục
        tiêu.
      </p>
      {previous && (
        <p>
          So với buổi cùng kịch bản và nhịp trước đó:{' '}
          {signed(stats.actual - runStats(previous).actual)} thời gian tập.
        </p>
      )}
      {report.splits.length > 0 && (
        <>
          <div className="rec-inline">
            <Button variant="outline" disabled={!tough.length} onClick={() => rerun(tough)}>
              Tập lại dòng khó hoặc dở dang
            </Button>
            <Button
              variant="outline"
              disabled={!stats.offPace.length}
              onClick={() => rerun(stats.offPace)}
            >
              Tập lại dòng lệch nhịp
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadText(reportText(report), 'kieu-buoi-tap.txt', 'text/plain;charset=utf-8')
              }
            >
              Xuất báo cáo TXT
            </Button>
          </div>
          <ol className="rec-splits">
            {report.splits.map((s, i) => (
              <li key={i}>
                <strong>
                  Vòng {s.pass} · Dòng {s.id}
                </strong>
                <p>{source(s.id).text}</p>
                <span>
                  {s.complete ? 'Hoàn tất' : 'Dở dang'} · {duration(s.actual)} /{' '}
                  {duration(s.target)} · {signed(s.actual - s.target)}
                </span>
                {(s.retries > 0 || s.hard) && (
                  <small>
                    {s.retries} lần đọc lại · {duration(s.retriedMs)} tập lại
                    {s.hard ? ' · Đã đánh dấu khó' : ''}
                  </small>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
      <Button onClick={close}>Về kịch bản</Button>
    </section>
  )
}
