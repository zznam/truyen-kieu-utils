'use client'

import Link from 'next/link'
import { useState } from 'react'
import { acts, motifs, people, type Scene } from '@/lib/atlas-scenes'
import { findScenes, knownPeople, sceneAtLine, sceneExcerpt, type AtlasProgress } from '@/lib/atlas'

export type SceneActions = {
  open: (id: number) => void
  toggle: (key: 'trail' | 'visits', id: number) => void
}

export function SceneCard({ scene }: { scene: Scene }) {
  return (
    <div className="atlas-text">
      <p>{scene.summary}</p>
      <details>
        <summary>Đọc đoạn dẫn</summary>
        <blockquote>
          {sceneExcerpt(scene).map(line => (
            <div key={line.id}>
              <small>{line.id}</small> {line.text}
            </div>
          ))}
        </blockquote>
        <p className="atlas-source">Nguyễn Du, Truyện Kiều · Bản văn trong ứng dụng</p>
      </details>
      <p>
        <strong>Câu hỏi đọc gần</strong>
        <br />
        {scene.question}
      </p>
      <div className="atlas-actions">
        <Link className="text-link" href={`/full?line=${scene.id}`}>
          Đọc từ dòng {scene.id}
        </Link>
        <Link
          className="text-link"
          href={`/reading-room?from=${scene.id}&to=${scene.end}&at=${scene.id}`}
        >
          Mở đoạn trong phòng đọc
        </Link>
        <Link className="text-link" href={`/motifs?from=${scene.id}&to=${scene.end}`}>
          Ghi mô-típ của cảnh
        </Link>
        <Link className="text-link" href={`/narrative-time?from=${scene.id}&to=${scene.end}`}>
          Xếp thời gian của cảnh
        </Link>
        <Link className="text-link" href={`/character-web?from=${scene.id}&to=${scene.end}`}>
          Khảo sát liên hệ nhân vật trong cảnh
        </Link>
      </div>
    </div>
  )
}

export function ScenePanel({
  available,
  scene,
  state,
  open,
  toggle,
}: SceneActions & { available: Scene[]; scene?: Scene; state: AtlasProgress }) {
  const [query, setQuery] = useState('')
  const [person, setPerson] = useState('')
  const [motif, setMotif] = useState('')
  const [unread, setUnread] = useState(false)
  const [line, setLine] = useState('')
  const [lookup, setLookup] = useState('')
  const [copyState, setCopyState] = useState<{ id: number; fallback: string } | null>(null)
  const availablePeople = knownPeople(available)
  const availableMotifs = [...new Set(available.flatMap(s => s.motifs))]
  const currentPerson = availablePeople.some(p => p === person) ? person : ''
  const currentMotif = availableMotifs.some(m => m === motif) ? motif : ''
  const matches = findScenes(available, query, currentPerson, currentMotif, unread, state.visits)
  const index = scene ? available.indexOf(scene) : -1
  return (
    <div className="atlas-columns">
      <section className="atlas-box">
        <h2>Mục lục cảnh</h2>
        <label>
          Tìm cảnh hoặc nhân vật
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        <div className="atlas-fields">
          <label>
            Nhân vật
            <select value={currentPerson} onChange={e => setPerson(e.target.value)}>
              <option value="">Tất cả</option>
              {availablePeople.map(p => (
                <option key={p} value={p}>
                  {people[p]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Mạch chủ đề
            <select value={currentMotif} onChange={e => setMotif(e.target.value)}>
              <option value="">Tất cả</option>
              {availableMotifs.map(m => (
                <option key={m} value={m}>
                  {motifs[m]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="atlas-check">
          <input type="checkbox" checked={unread} onChange={e => setUnread(e.target.checked)} /> Chỉ
          cảnh chưa đọc
        </label>
        <ul className="atlas-list">
          {matches.map(s => (
            <li key={s.id}>
              <button type="button" aria-pressed={s.id === scene?.id} onClick={() => open(s.id)}>
                <small>
                  Dòng {s.id}–{s.end}
                  {state.visits.includes(s.id) && ' · Đã đọc'}
                </small>
                {s.title}
              </button>
            </li>
          ))}
        </ul>
        {!matches.length && <p>Chưa có cảnh phù hợp với bộ lọc và giới hạn đọc.</p>}
        <form
          onSubmit={e => {
            e.preventDefault()
            const found = sceneAtLine(available, Number(line))
            if (found) open(found.id)
            setLookup(
              found ? `Đã mở mốc ở dòng ${found.id}.` : 'Chưa có cảnh mở nào trước dòng này.'
            )
          }}
        >
          <label>
            Tìm mốc tại hoặc trước dòng
            <input
              type="number"
              required
              min={1}
              max={state.through}
              value={line}
              onChange={e => setLine(e.target.value)}
            />
          </label>
          <button className="button secondary">Tìm mốc</button>
          <p role="status">{lookup}</p>
        </form>
      </section>
      {scene && (
        <article className="atlas-box atlas-detail" aria-label="Cảnh đang đọc">
          <p className="atlas-source">
            {acts[scene.act]} · Dòng {scene.id}–{scene.end}
          </p>
          <h2 id="atlas-scene-heading" tabIndex={-1}>
            {scene.title}
          </h2>
          <p>{scene.cast.map(p => people[p]).join(' · ')}</p>
          <SceneCard scene={scene} />
          <div className="atlas-actions">
            <button
              className="button secondary"
              aria-pressed={state.visits.includes(scene.id)}
              onClick={() => toggle('visits', scene.id)}
            >
              {state.visits.includes(scene.id) ? 'Đã đọc cảnh' : 'Đánh dấu đã đọc'}
            </button>
            <button
              className="button secondary"
              aria-pressed={state.trail.includes(scene.id)}
              onClick={() => toggle('trail', scene.id)}
            >
              {state.trail.includes(scene.id) ? 'Bỏ khỏi lộ trình' : 'Thêm vào lộ trình'}
            </button>
          </div>
          <div className="atlas-actions">
            <button
              className="text-link"
              disabled={index <= 0}
              onClick={() => open(available[index - 1].id)}
            >
              Cảnh trước
            </button>
            <button
              className="text-link"
              disabled={index < 0 || index >= available.length - 1}
              onClick={() => open(available[index + 1].id)}
            >
              Cảnh sau
            </button>
            <button
              className="text-link"
              onClick={async () => {
                const url = new URL('/atlas', window.location.origin)
                url.searchParams.set('scene', String(scene.id))
                try {
                  await navigator.clipboard.writeText(url.href)
                  setCopyState({ id: scene.id, fallback: '' })
                } catch {
                  setCopyState({ id: scene.id, fallback: url.href })
                }
              }}
            >
              Chép liên kết cảnh
            </button>
          </div>
          {copyState?.id === scene.id &&
            (copyState.fallback ? (
              <label>
                Liên kết để sao chép
                <input
                  readOnly
                  value={copyState.fallback}
                  onFocus={e => e.currentTarget.select()}
                />
              </label>
            ) : (
              <p role="status">Đã chép liên kết đến cảnh.</p>
            ))}
        </article>
      )}
    </div>
  )
}
