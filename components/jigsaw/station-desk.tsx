import { useState } from 'react'
import Link from 'next/link'
import { downloadText } from '@/components/download-text'
import { excerpt } from '@/lib/reading-room'
import {
  moveBoundary,
  packetFor,
  returnFile,
  type Jigsaw,
  type Packet,
  type Station,
} from '@/lib/jigsaw'

export function StationDesk({
  project,
  update,
  open,
}: {
  project: Jigsaw
  update: (p: Jigsaw) => void
  open: (packet: Packet) => void
}) {
  const [index, setIndex] = useState(0)
  const i = Math.min(index, project.stations.length - 1)
  const station = project.stations[i]
  const next = project.stations[i + 1]
  const packet = packetFor(project, i)
  function edit(patch: Partial<Station>) {
    update({
      ...project,
      stations: project.stations.map((s, n) => (n === i ? { ...s, ...patch } : s)),
    })
  }
  function boundary(step: -1 | 1) {
    const candidate = moveBoundary(project, i, step)
    if (!candidate) return
    if (
      (station.slip || next?.slip) &&
      !window.confirm(
        'Đổi ranh giới có thể bỏ phiếu đã nhận nếu dòng dẫn chứng chuyển sang mảnh khác. Tiếp tục?'
      )
    )
      return
    update(candidate)
  }
  return (
    <section className="jg-card">
      <h2>Bộ mảnh chuyên gia</h2>
      <label>
        Mảnh đang soạn
        <select value={i} onChange={e => setIndex(Number(e.target.value))}>
          {project.stations.map((s, n) => (
            <option value={n} key={n}>
              Mảnh {n + 1} · dòng {s.range.start}–{s.range.end}
            </option>
          ))}
        </select>
      </label>
      <Poem packet={packet} />
      {next && (
        <div className="jg-row">
          <button
            className="button secondary"
            disabled={excerpt(station.range).length === 1}
            onClick={() => boundary(-1)}
          >
            Nhường dòng cuối cho mảnh sau
          </button>
          <button
            className="button secondary"
            disabled={excerpt(next.range).length === 1}
            onClick={() => boundary(1)}
          >
            Nhận dòng đầu của mảnh sau
          </button>
        </div>
      )}
      <label>
        Nhiệm vụ chuyên gia
        <textarea
          value={station.task}
          maxLength={360}
          onChange={e => {
            if (station.slip && !window.confirm('Đổi nhiệm vụ và bỏ phiếu trả theo nhiệm vụ cũ?'))
              return
            edit({ task: e.target.value, slip: null })
          }}
        />
      </label>
      <label>
        Định hướng riêng của giáo viên
        <textarea
          value={station.guide}
          maxLength={600}
          onChange={e => edit({ guide: e.target.value })}
        />
      </label>
      {station.slip && (
        <p>
          Phiếu đã nhận · dòng {station.slip.line} · {station.slip.idea}
        </p>
      )}
      <div className="jg-row">
        <button className="button secondary" onClick={() => open(packet)}>
          Thử vai nhóm chuyên gia
        </button>
        <button
          className="button secondary"
          onClick={() =>
            downloadText(
              JSON.stringify(packet, null, 2),
              'manh-chuyen-gia-' + (i + 1) + '.json',
              'application/json'
            )
          }
        >
          Tải mảnh giao cho học sinh
        </button>
      </div>
    </section>
  )
}
function Poem({ packet }: { packet: Packet }) {
  return (
    <div className="jg-poem">
      {excerpt(packet.focus.range).map(v => (
        <p key={v.id}>
          <Link href={`/full?line=${v.id}`}>{v.id}</Link> {v.text}
        </p>
      ))}
      <small>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.</small>
    </div>
  )
}
export function PupilPacket({ packet, back }: { packet: Packet; back: () => void }) {
  const lines = excerpt(packet.focus.range)
  const [line, setLine] = useState(lines[0].id)
  const [idea, setIdea] = useState('')
  const [question, setQuestion] = useState('')
  const result = returnFile(packet, { line, idea, question })
  return (
    <section className="jg-card">
      <h2>Mảnh chuyên gia {packet.station}</h2>
      <Poem packet={packet} />
      <h3>Nhiệm vụ của nhóm</h3>
      <p>{packet.focus.task}</p>
      <p>Câu hỏi chung · {packet.synthesis}</p>
      <label>
        Dòng làm dẫn chứng
        <select value={line} onChange={e => setLine(Number(e.target.value))}>
          {lines.map(l => (
            <option key={l.id} value={l.id}>
              {l.id} · {l.text}
            </option>
          ))}
        </select>
      </label>
      <label>
        Điều sẽ dạy lại
        <textarea maxLength={500} value={idea} onChange={e => setIdea(e.target.value)} />
      </label>
      <label>
        Câu hỏi cho nhóm nhà
        <textarea maxLength={300} value={question} onChange={e => setQuestion(e.target.value)} />
      </label>
      <div className="jg-row">
        <button
          className="button primary"
          disabled={!result}
          onClick={() => {
            if (result)
              downloadText(result, 'phieu-tra-manh-' + packet.station + '.json', 'application/json')
          }}
        >
          Tải phiếu trả về
        </button>
        <button
          className="button secondary"
          onClick={() => {
            if (
              (idea || question) &&
              !window.confirm('Rời phiếu này? Hãy tải phần trả lời muốn giữ.')
            )
              return
            back()
          }}
        >
          Về bàn giáo viên
        </button>
      </div>
    </section>
  )
}
