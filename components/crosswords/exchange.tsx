import { useRef, useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  creatorFile,
  FILE_LIMIT,
  learnerFile,
  publish,
  readCrossword,
  same,
  startLesson,
  type Player,
  type Edit,
} from '@/lib/crossword'
import { printCrossword } from '@/lib/crossword-print'
import type { Puzzle } from '@/lib/crossword-grid'
type Incoming = Exclude<ReturnType<typeof readCrossword>, null>
export function Exchange({
  s,
  p,
  edit,
  play,
  tab,
  setTab,
}: {
  s: Puzzle
  p: Player
  edit: Edit<Puzzle>
  play: Edit<Player>
  tab: 'author' | 'pupil'
  setTab: (tab: 'author' | 'pupil') => void
}) {
  const [pending, setPending] = useState<{ data: Incoming; base: string } | null>(null),
    [msg, setMsg] = useState('')
  const ticket = useRef(0),
    lesson = publish(s)
  function toPlayer() {
    if (!lesson) return
    if (p.lesson && !window.confirm('Thay đề và lượt giải hiện tại bằng bản vừa soạn?')) return
    if (play(latest => (same(latest, p) ? startLesson(lesson) : latest))) {
      setTab('pupil')
      setMsg('Đã mở đề trên bàn giải.')
    } else setMsg('Lượt giải đã thay đổi. Hãy đọc lại.')
  }
  return (
    <section className="cross-card">
      <h2>{tab === 'author' ? 'Ấn bản và bản sao' : 'Nhận đề học sinh'}</h2>
      {tab === 'author' && (
        <>
          <p>
            Đề gồm nhan đề, gợi ý và tọa độ nguồn của các từ đã xếp. Người nhận có thể lần ra đáp án
            từ bản văn. Ghi chú riêng và từ chưa xếp ở trong bản sao soạn.
          </p>
          <div className="cross-actions">
            <button className="button primary" disabled={!lesson} onClick={toPlayer}>
              Giải thử bản đã xếp
            </button>
            <button
              className="button secondary"
              disabled={!lesson}
              onClick={() => {
                if (lesson)
                  downloadText(learnerFile(lesson), 'de-o-chu-kieu.json', 'application/json')
              }}
            >
              Tải đề học sinh
            </button>
            <button
              className="text-button"
              disabled={!lesson}
              onClick={() => {
                if (lesson)
                  downloadText(
                    printCrossword(lesson, false),
                    'phieu-o-chu-kieu.html',
                    'text/html;charset=utf-8'
                  )
              }}
            >
              Tải phiếu trắng để in
            </button>
            <button
              className="text-button"
              disabled={!lesson}
              onClick={() => {
                if (lesson)
                  downloadText(
                    printCrossword(lesson, true),
                    'dap-an-o-chu-kieu.html',
                    'text/html;charset=utf-8'
                  )
              }}
            >
              Tải bản đáp án để in
            </button>
            <button
              className="text-button"
              onClick={() =>
                downloadText(creatorFile(s), 'ban-soan-o-chu-kieu.json', 'application/json')
              }
            >
              Tải bản sao soạn riêng
            </button>
          </div>
        </>
      )}
      <label>
        {tab === 'author' ? 'Đọc bản sao soạn bài' : 'Đọc tệp đề học sinh'}
        <input
          type="file"
          accept=".json,application/json"
          onChange={async e => {
            const turn = ++ticket.current,
              file = e.target.files?.[0],
              mode = tab,
              base = JSON.stringify(mode === 'author' ? s : p)
            e.target.value = ''
            setPending(null)
            setMsg('')
            if (!file) return
            try {
              const data = file.size <= FILE_LIMIT ? readCrossword(await file.text()) : null
              if (turn !== ticket.current) return
              if (data?.kind !== mode) {
                setMsg('Tệp sai loại, quá lớn hoặc có bố cục không hợp lệ.')
                return
              }
              setPending({ data, base })
            } catch {
              if (turn === ticket.current) setMsg('Không đọc được tệp.')
            }
          }}
        />
      </label>
      {pending?.data.kind === tab && (
        <>
          <p>
            {pending.data.kind === 'author' ? pending.data.puzzle.title : pending.data.lesson.title}{' '}
            ·{' '}
            {pending.data.kind === 'author'
              ? pending.data.puzzle.entries.length
              : pending.data.lesson.entries.length}{' '}
            từ
          </p>
          <button
            className="button secondary"
            onClick={() => {
              const { base, data } = pending
              const ok =
                data.kind === 'author'
                  ? edit(latest => (JSON.stringify(latest) === base ? data.puzzle : latest))
                  : play(latest =>
                      JSON.stringify(latest) === base ? startLesson(data.lesson) : latest
                    )
              setMsg(
                ok ? 'Đã mở tệp đã chọn.' : 'Nội dung đã đổi từ khi chọn tệp. Hãy đọc lại tệp.'
              )
              setPending(null)
            }}
          >
            {tab === 'author' ? 'Thay bản soạn bằng tệp này' : 'Mở đề này và bắt đầu lượt mới'}
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </section>
  )
}
