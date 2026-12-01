'use client'
import { useMemo, useRef, useState } from 'react'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import {
  buildJigsaw,
  coverage,
  FILE_LIMIT,
  homeSheet,
  parseJigsaw,
  phases,
  readPacket,
  readReturn,
  routeText,
  type Jigsaw,
  type Packet,
} from '@/lib/jigsaw'
import { GroupBoard } from './group-board'
import { StationDesk, PupilPacket } from './station-desk'

function newPlanId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('')
}

export function JigsawEntry() {
  const range = useSuggestedExcerpt() ?? { start: 1, end: 8 }
  return <Desk key={range.start + '/' + range.end} range={range} />
}
function Desk({ range }: { range: ReadingRange }) {
  const [project, setProject] = useState(
    () => buildJigsaw(newPlanId(), range, Math.min(4, excerpt(range).length), 16, 4)!
  )
  const [packet, setPacket] = useState<Packet | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [kind, setKind] = useState('home')
  const [selection, setSelection] = useState(1)
  const revision = useRef(0)
  const [generation, setGeneration] = useState(0)
  const count = kind === 'seat' ? project.seats.length : project.homes
  const selected = Math.min(selection, count)
  const plan = useMemo(() => phases(project), [project])
  const paper = useMemo(() => {
    if (kind === 'home') return homeSheet(project, selected)
    if (kind === 'seat')
      return (
        (project.seats[selected - 1].absent ? 'Ghế vắng · ' : '') + routeText(project, selected)
      )
    const { byHome, experts } = coverage(project)
    return [
      'Sổ điều phối · dành cho giáo viên',
      ...project.stations.map(
        (s, i) =>
          `Mảnh ${i + 1} · dòng ${s.range.start}–${s.range.end}\nChuyên gia: ${experts[i].join(', ') || 'chưa có'}\nĐịnh hướng riêng: ${s.guide || '—'}`
      ),
      ...byHome.map(
        (group, h) =>
          `Nhà ${h + 1} · ${group.map((ids, i) => `mảnh ${i + 1}: ${ids.join(', ') || 'thiếu'}`).join(' / ')}`
      ),
      ...plan.map(s => `Phút ${s.start}–${s.end} · ${s.label}`),
      'Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.',
    ].join('\n\n')
  }, [project, kind, selected, plan])
  function update(next: Jigsaw) {
    revision.current++
    setProject(next)
    setMessage('')
  }
  function replace(next: Jigsaw) {
    update(next)
    setKind('home')
    setSelection(1)
    setGeneration(v => v + 1)
  }
  function synthesis(next: string) {
    if (
      project.stations.some(s => s.slip) &&
      !window.confirm('Đổi câu hỏi tổng hợp và bỏ các phiếu trả theo câu hỏi cũ?')
    )
      return
    update({
      ...project,
      synthesis: next,
      stations: project.stations.map(s => ({ ...s, slip: null })),
    })
  }
  async function read(file: File | undefined, type: 'packet' | 'return' | 'backup') {
    if (!file) return
    if (file.size > FILE_LIMIT) {
      setMessage('Tệp vượt giới hạn 192 KB.')
      return
    }
    const was = revision.current
    try {
      setBusy(true)
      const raw = JSON.parse(await file.text())
      if (was !== revision.current) {
        setMessage('Bàn làm việc đã đổi. Chọn lại tệp để tiếp tục.')
        return
      }
      if (type === 'packet') {
        const next = readPacket(raw)
        if (!next) throw new Error()
        setPacket(next)
        setMessage('')
        return
      }
      if (type === 'return') {
        const response = readReturn(raw, project)
        if (!response) {
          setMessage(
            'Phiếu không khớp lớp, mảnh, nhiệm vụ, câu hỏi chung hoặc dòng dẫn chứng hiện tại.'
          )
          return
        }
        if (
          project.stations[response.index].slip &&
          !window.confirm('Thay phiếu đã nhận của mảnh này?')
        )
          return
        update({
          ...project,
          stations: project.stations.map((s, i) =>
            i === response.index ? { ...s, slip: response.slip } : s
          ),
        })
        setMessage('Đã nhận phiếu cho mảnh ' + (response.index + 1) + '.')
        return
      }
      const restored =
        raw?.format === 'kieu-jigsaw-teacher-v1' && raw.edition === 'truyen-kieu-utils-v1'
          ? parseJigsaw(raw.project)
          : null
      if (!restored) throw new Error()
      if (window.confirm('Thay lớp hiện tại bằng bản sao riêng?')) {
        replace(restored)
        setMessage('Đã khôi phục lớp.')
      }
    } catch {
      setMessage('Tệp không hợp lệ cho hoạt động này.')
    } finally {
      setBusy(false)
    }
  }
  if (packet) return <PupilPacket packet={packet} back={() => setPacket(null)} />
  return (
    <>
      <fieldset className="jg-board" disabled={busy} aria-label="Bàn giáo viên">
        <details className="jg-card">
          <summary>Chia lại lớp và đoạn thơ</summary>
          <form
            key={generation}
            onSubmit={e => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              const next = buildJigsaw(
                newPlanId(),
                { start: Number(form.get('from')), end: Number(form.get('to')) },
                Number(form.get('parts')),
                Number(form.get('pupils')),
                Number(form.get('homes'))
              )
              if (!next) {
                setMessage(
                  'Chọn 1–40 dòng, tối đa 6 mảnh và mỗi mảnh ít nhất một dòng. Số nhóm nhà phải nằm trong số ghế.'
                )
                return
              }
              if (
                window.confirm(
                  'Dựng lớp mới và thay toàn bộ phân công, nhiệm vụ cùng phiếu hiện tại?'
                )
              ) {
                replace(next)
                setMessage('Đã lập lớp ghép mảnh.')
              }
            }}
          >
            <div className="jg-fields">
              {[
                ['from', 'Từ dòng', project.range.start],
                ['to', 'Đến dòng', project.range.end],
                ['parts', 'Số mảnh', project.stations.length],
                ['pupils', 'Số ghế ẩn danh', project.seats.length],
                ['homes', 'Số nhóm nhà', project.homes],
              ].map(([name, label, value]) => (
                <label key={name}>
                  {label}
                  <input type="number" name={String(name)} min="1" required defaultValue={value} />
                </label>
              ))}
            </div>
            <button className="button primary">Lập lớp mới</button>
          </form>
        </details>
        <div className="jg-columns" key={generation}>
          <StationDesk
            project={project}
            update={update}
            open={p => {
              setPacket(p)
              setMessage('')
            }}
          />
          <GroupBoard project={project} update={update} />
        </div>
        <section className="jg-card">
          <h2>Lịch dạy lại</h2>
          <label>
            Câu hỏi tổng hợp cho mọi nhóm nhà
            <textarea
              maxLength={360}
              value={project.synthesis}
              onChange={e => synthesis(e.target.value)}
            />
          </label>
          <div className="jg-fields">
            {(['expert', 'share', 'synthesis'] as const).map(key => (
              <label key={key}>
                {
                  {
                    expert: 'Phút họp chuyên gia',
                    share: 'Phút mỗi lượt dạy lại',
                    synthesis: 'Phút tổng hợp',
                  }[key]
                }
                <select
                  value={project.minutes[key]}
                  onChange={e =>
                    update({
                      ...project,
                      minutes: { ...project.minutes, [key]: Number(e.target.value) },
                    })
                  }
                >
                  {Array.from({ length: key === 'share' ? 30 : 60 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <ol>
            {plan.map(p => (
              <li key={p.start}>
                Phút {p.start}–{p.end} · {p.label}
              </li>
            ))}
          </ol>
        </section>
        <section className="jg-card">
          <h2>Phiếu mang đến lớp</h2>
          <div className="jg-fields">
            <label>
              Loại phiếu
              <select
                value={kind}
                onChange={e => {
                  setKind(e.target.value)
                  setSelection(1)
                }}
              >
                <option value="home">Phiếu tổng hợp nhóm nhà</option>
                <option value="seat">Thẻ hành trình cá nhân</option>
                <option value="teacher">Sổ điều phối riêng</option>
              </select>
            </label>
            {kind !== 'teacher' && (
              <label>
                {kind === 'seat' ? 'Ghế nhận thẻ' : 'Nhóm nhà nhận phiếu'}
                <select value={selected} onChange={e => setSelection(Number(e.target.value))}>
                  {Array.from({ length: count }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <pre className="jg-paper">{paper}</pre>
          <div className="jg-row">
            <button className="button secondary" onClick={() => window.print()}>
              In phiếu đang xem
            </button>
            <button
              className="button secondary"
              onClick={() =>
                downloadText(
                  paper,
                  kind === 'teacher' ? 'so-dieu-phoi-rieng.txt' : 'phieu-ghep-manh.txt',
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải phiếu TXT
            </button>
          </div>
        </section>
        <section className="jg-card">
          <h2>Trao đổi mảnh và phiếu</h2>
          <label>
            Mở mảnh chuyên gia được giao
            <input
              type="file"
              accept=".json"
              onChange={e => {
                void read(e.target.files?.[0], 'packet')
                e.target.value = ''
              }}
            />
          </label>
          <label>
            Nhận phiếu trả của nhóm chuyên gia
            <input
              type="file"
              accept=".json"
              onChange={e => {
                void read(e.target.files?.[0], 'return')
                e.target.value = ''
              }}
            />
          </label>
          <details>
            <summary>Bản sao riêng của lớp</summary>
            <p>
              Lớp chỉ giữ trong phiên hiện tại. Tải bản sao để giữ phân công, phiếu đã nhận và định
              hướng riêng.
            </p>
            <button
              className="button secondary"
              onClick={() =>
                downloadText(
                  JSON.stringify(
                    { format: 'kieu-jigsaw-teacher-v1', edition: 'truyen-kieu-utils-v1', project },
                    null,
                    2
                  ),
                  'lop-ghep-manh-rieng.json',
                  'application/json'
                )
              }
            >
              Tải bản sao lớp
            </button>
            <label>
              Khôi phục lớp từ JSON
              <input
                type="file"
                accept=".json"
                onChange={e => {
                  void read(e.target.files?.[0], 'backup')
                  e.target.value = ''
                }}
              />
            </label>
          </details>
        </section>
        {message && <p role="status">{message}</p>}
      </fieldset>
      <div className="jg-print">{paper}</div>
    </>
  )
}
