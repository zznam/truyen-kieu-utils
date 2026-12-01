'use client'
import { useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { useLocalStore } from '@/hooks/use-local-store'
import { downloadText } from '@/components/download-text'
import { type ReadingRange } from '@/lib/reading-room'
import {
  backup,
  deleteMotif,
  editMotif,
  emptyShelf,
  functions,
  keepMotif,
  LIMITS,
  motifCoverage,
  MOTIF_KEY,
  newMotif,
  parseShelf,
  readBackup,
  sourceKey,
  trajectory,
  type EditMotif,
  type Motif,
} from '@/lib/motifs'
import { decodeTrail, publicTrail } from '@/lib/motifs-trail'
import { Capture, SightingEditor } from './evidence-panel'
import { LinksPanel, sightLabel } from './links-panel'
import { SharedView, SharePanel } from './trail-panel'

function BackupPanel({
  m,
  add,
  full,
}: {
  m: Motif | null
  add: (m: Motif) => boolean
  full: boolean
}) {
  const [incoming, setIncoming] = useState<Motif | null>(null),
    [message, setMessage] = useState('')
  const ticket = useRef(0)
  return (
    <details className="mot-panel">
      <summary>Bản sao hồ sơ riêng</summary>
      {m && (
        <button
          className="text-button"
          onClick={() => downloadText(backup(m), 'ho-so-mo-tip.json', 'application/json')}
        >
          Tải hồ sơ kèm lời bình
        </button>
      )}
      <label>
        Đọc bản sao mô-típ
        <input
          accept=".json,application/json"
          type="file"
          onChange={async e => {
            const request = ++ticket.current
            const file = e.target.files?.[0]
            e.target.value = ''
            setIncoming(null)
            setMessage('')
            if (!file) return
            try {
              const result =
                file.size <= LIMITS.bytes
                  ? readBackup(await file.text(), crypto.randomUUID())
                  : null
              if (request !== ticket.current) return
              setIncoming(result)
              if (!result) setMessage('Bản sao quá lớn hoặc không hợp lệ.')
            } catch {
              if (request === ticket.current) setMessage('Không đọc được tệp.')
            }
          }}
        />
      </label>
      {incoming && (
        <>
          <p>
            {incoming.name} · {incoming.sightings.length} dấu · {incoming.links.length} liên hệ
          </p>
          <button
            className="button secondary"
            disabled={full}
            onClick={() => {
              if (add(incoming)) {
                setIncoming(null)
                setMessage('Đã nhập bản riêng vào sổ.')
              }
            }}
          >
            Nhập thành hồ sơ mới
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </details>
  )
}
function Workspace({
  m,
  edit,
  suggested,
}: {
  m: Motif
  edit: EditMotif
  suggested: ReadingRange | null
}) {
  const [active, setActive] = useState('')
  const [query, setQuery] = useState(''),
    [fn, setFn] = useState(''),
    [isolated, setIsolated] = useState(false)
  const selected = m.sightings.find(s => sourceKey(s) === active) ?? m.sightings[0]
  const visible = trajectory(m, query, fn, isolated)
  const stats = motifCoverage(visible)
  function open(key: string) {
    setActive(key)
    requestAnimationFrame(() => document.getElementById('mot-open')?.focus())
  }
  return (
    <div className="mot-workspace">
      <section className="mot-panel">
        <h2>{m.name}</h2>
        <label>
          Câu hỏi theo dõi
          <textarea
            maxLength={400}
            rows={2}
            value={m.question}
            onChange={e => edit(latest => ({ ...latest, question: e.target.value }))}
          />
        </label>
      </section>
      <Capture suggested={suggested} m={m} edit={edit} open={open} />
      <section className="mot-panel">
        <h2>Hành trình trong bản văn</h2>
        <div className="mot-fields">
          <label>
            Tìm dẫn chứng, dạng hoặc lời bình
            <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          <label>
            Lọc chức năng
            <select value={fn} onChange={e => setFn(e.target.value)}>
              <option value="">Mọi chức năng</option>
              {Object.entries(functions).map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="mot-check">
          <input type="checkbox" checked={isolated} onChange={e => setIsolated(e.target.checked)} />
          Chỉ dấu chưa nối
        </label>
        <p>
          {visible.length}/{m.sightings.length} dấu · {stats.lines} dòng có dấu · {stats.contexts}{' '}
          dòng văn cảnh phân biệt
        </p>
        {stats.widest && (
          <p>
            Khoảng cách lớn nhất giữa hai dấu liền nhau: {stats.widest.gap} dòng (dòng{' '}
            {stats.widest.from.line} đến {stats.widest.to.line}).
          </p>
        )}
        <ol className="mot-list">
          {visible.map(s => (
            <li key={sourceKey(s)}>
              <button
                className="mot-index"
                aria-current={selected && sourceKey(s) === sourceKey(selected) ? true : undefined}
                onClick={() => open(sourceKey(s))}
              >
                {sightLabel(s)}
              </button>{' '}
              <small>
                {s.form && s.form + ' · '}
                {functions[s.function]}
              </small>
            </li>
          ))}
        </ol>
        {!visible.length && (
          <p>
            {m.sightings.length
              ? 'Không có dấu phù hợp với bộ lọc.'
              : 'Chưa có dấu. Chọn tiếng trong đoạn thơ để bắt đầu hành trình.'}
          </p>
        )}
      </section>
      {selected && (
        <div tabIndex={-1} id="mot-open">
          <SightingEditor key={sourceKey(selected)} m={m} s={selected} edit={edit} />
        </div>
      )}
      <LinksPanel m={m} edit={edit} open={open} />
      <SharePanel trail={publicTrail(m, visible)} />
    </div>
  )
}
function PrivateDesk() {
  const { state, update, ready, storageAvailable } = useLocalStore(
    MOTIF_KEY,
    emptyShelf,
    parseShelf
  )
  const suggested = useSuggestedExcerpt()
  const [title, setTitle] = useState(''),
    [active, setActive] = useState(''),
    [notice, setNotice] = useState('')
  const m = state.motifs.find(item => item.id === active) ?? state.motifs[0] ?? null
  const full = state.motifs.length >= LIMITS.motifs
  function add(p: Motif) {
    const saved = update(s => keepMotif(s, p))
    if (saved) setActive(p.id)
    return saved
  }
  const edit: EditMotif = fn => !!m && update(s => editMotif(s, m.id, fn))
  return (
    <div className="shell page-content mot-page">
      <header className="mot-heading">
        <h1>Sổ mô-típ Kiều</h1>
        <p>
          Lần theo một hình ảnh hoặc tình huống qua những đoạn thơ khác nhau, rồi đối chiếu cách nó
          trở lại, đổi khác hay tạo tương phản.
        </p>
      </header>
      {!ready ? (
        <p role="status">Đang mở sổ…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="status">
              Chưa lưu được vào thiết bị. Bạn vẫn có thể làm việc trong phiên này và tải bản sao
              riêng.
            </p>
          )}
          <div className="mot-layout">
            <aside>
              <section className="mot-panel">
                <h2>Hồ sơ mô-típ</h2>
                <form
                  onSubmit={e => {
                    e.preventDefault()
                    const next = newMotif(crypto.randomUUID(), title)
                    if (next && add(next)) {
                      setTitle('')
                      setNotice('')
                    }
                  }}
                >
                  <label>
                    Tên mô-típ mới
                    <input
                      maxLength={80}
                      required
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="Ví dụ: bóng trăng"
                    />
                  </label>
                  <button className="button primary" disabled={full || !title.trim()}>
                    Lập hồ sơ mô-típ
                  </button>
                </form>
                <small>
                  {state.motifs.length}/{LIMITS.motifs} hồ sơ
                </small>
                {m && (
                  <>
                    <label>
                      Hồ sơ đang mở
                      <select value={m.id} onChange={e => setActive(e.target.value)}>
                        {state.motifs.map(x => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="text-button"
                      onClick={() => {
                        if (
                          window.confirm('Xóa toàn bộ hồ sơ, các dấu và lời bình?') &&
                          !update(s => deleteMotif(s, m))
                        )
                          setNotice('Hồ sơ đã thay đổi ở thẻ khác. Hãy kiểm tra lại.')
                      }}
                    >
                      Xóa hồ sơ đang mở
                    </button>
                  </>
                )}
                <p role="status">{notice}</p>
              </section>
              <BackupPanel m={m} add={add} full={full} />
            </aside>
            {m ? (
              <Workspace key={m.id} m={m} edit={edit} suggested={suggested} />
            ) : (
              <section className="mot-panel">
                <h2>Bắt đầu một hành trình</h2>
                <p>Đặt tên cho mô-típ cần tìm hiểu, sau đó chọn một đoạn thơ làm dấu đầu tiên.</p>
                {suggested && (
                  <p>
                    Đã chọn từ Phòng đọc · dòng {suggested.start}–{suggested.end}
                  </p>
                )}
              </section>
            )}
          </div>
          <small>Nguyễn Du · Truyện Kiều · số dòng theo bản văn trong ứng dụng</small>
        </>
      )}
    </div>
  )
}
export function MotifDesk() {
  const params = useSearchParams()
  return params.has('trail') ? (
    <SharedView trail={decodeTrail(params.get('trail') ?? '', params.get('arcs') ?? '')} />
  ) : (
    <PrivateDesk />
  )
}
