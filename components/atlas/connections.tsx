'use client'

import { useState } from 'react'
import { comparePeople, knownPeople } from '@/lib/atlas'
import { people, motifs, type Person, type Scene } from '@/lib/atlas-scenes'
import { SceneCard } from './scene-panel'

function SceneLinks({ scenes, open }: { scenes: Scene[]; open: (id: number) => void }) {
  if (!scenes.length) return <p>Chưa có cảnh trong giới hạn đọc.</p>
  return (
    <ul className="atlas-list">
      {scenes.map(s => (
        <li key={s.id}>
          <button onClick={() => open(s.id)}>
            {s.title}
            <small>
              Dòng {s.id}–{s.end}
            </small>
          </button>
        </li>
      ))}
    </ul>
  )
}
export function CastPanel({ available, open }: { available: Scene[]; open: (id: number) => void }) {
  const [chosen, setChosen] = useState<Person>('kieu')
  const [other, setOther] = useState<Person>('van')
  const cast = knownPeople(available)
  const first = cast.includes(chosen) ? chosen : cast[0]
  const peers = cast.filter(p => p !== first)
  const second = peers.includes(other) ? other : peers[0]
  if (!first) return <p>Hãy mở một cảnh để xem nhân vật.</p>
  const thread = available.filter(s => s.cast.includes(first))
  const pair = second && comparePeople(available, first, second)
  return (
    <section className="atlas-box">
      <h2>Dấu chân nhân vật</h2>
      <p>Danh sách tính cả người có mặt và người được nhắc đến trong các cảnh đã mở.</p>
      <div className="atlas-fields">
        <label>
          Theo nhân vật
          <select value={first} onChange={e => setChosen(e.target.value as Person)}>
            {cast.map(p => (
              <option key={p} value={p}>
                {people[p]}
              </option>
            ))}
          </select>
        </label>
        {second && (
          <label>
            Đối chiếu với
            <select value={second} onChange={e => setOther(e.target.value as Person)}>
              {peers.map(p => (
                <option key={p} value={p}>
                  {people[p]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <h3>Hành trình của {people[first]}</h3>
      <p>
        {thread.length} cảnh · Từ dòng {thread[0].id} đến dòng {thread[thread.length - 1].end}
      </p>
      <SceneLinks scenes={thread} open={open} />
      {pair && (
        <div className="atlas-pair">
          <div>
            <h3>Cùng xuất hiện hoặc được nhắc</h3>
            <SceneLinks scenes={pair.both} open={open} />
          </div>
          <div>
            <h3>Chỉ có {people[first]} trong hai người</h3>
            <SceneLinks scenes={pair.firstOnly} open={open} />
          </div>
          <div>
            <h3>Chỉ có {people[second]} trong hai người</h3>
            <SceneLinks scenes={pair.secondOnly} open={open} />
          </div>
        </div>
      )}
    </section>
  )
}
export function ComparePanel({ available }: { available: Scene[] }) {
  const [left, setLeft] = useState(0)
  const [right, setRight] = useState(0)
  if (available.length < 2) return <p>Mở ít nhất hai cảnh để đối chiếu.</p>
  const a = available.find(s => s.id === left) ?? available[0]
  const others = available.filter(s => s !== a)
  const b = others.find(s => s.id === right) ?? others[0]
  const common = a.motifs.filter(m => b.motifs.includes(m))
  const shared = a.cast.filter(p => b.cast.includes(p))
  return (
    <section className="atlas-box">
      <h2>Hai cảnh soi nhau</h2>
      <div className="atlas-pair">
        {[a, b].map((scene, i) => (
          <div key={i}>
            <label>
              {i === 0 ? 'Cảnh thứ nhất' : 'Cảnh thứ hai'}
              <select
                value={scene.id}
                onChange={e => (i === 0 ? setLeft : setRight)(Number(e.target.value))}
              >
                {(i === 0 ? available : others).map(s => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <p className="atlas-source">
              Dòng {scene.id}–{scene.end}
            </p>
            <SceneCard scene={scene} />
          </div>
        ))}
      </div>
      <h3>Điểm nối giữa hai cảnh</h3>
      <p>
        Chủ đề chung ·{' '}
        {common.map(m => motifs[m]).join(', ') || 'Chưa có chủ đề chung trong bản đồ.'}
      </p>
      <p>
        Nhân vật chung ·{' '}
        {shared.map(p => people[p]).join(', ') || 'Chưa có nhân vật chung trong bản đồ.'}
      </p>
      <p>Hai mốc mở đầu cách nhau {Math.abs(a.id - b.id)} dòng trong bản văn.</p>
    </section>
  )
}
