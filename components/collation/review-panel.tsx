'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  GAP,
  groups,
  kindNames,
  tokenDiff,
  variantKind,
  type Locus,
  type Profile,
} from '@/lib/collation-align'
import {
  decide,
  decisionState,
  filterLoci,
  filterNames,
  profileNames,
  type Decision,
  type Dossier,
  type Filter,
} from '@/lib/collation'

const states = {
  open: 'Chờ quyết định',
  accepted: 'Đã chọn',
  question: 'Để ngỏ',
  stale: 'Cần xét lại',
}
type Props = {
  d: Dossier
  loci: Locus[]
  profile: Profile
  onProfile: (p: Profile) => void
  save: (l: Locus, choice: string, custom: string, note: string, expected?: Decision) => boolean
  clear: (key: string, expected: Decision) => boolean
}
function DecisionEditor({ d, l, save, clear }: Pick<Props, 'd' | 'save' | 'clear'> & { l: Locus }) {
  const existing = d.decisions.find(r => r.key === l.key)
  const [initial, setInitial] = useState(existing)
  const [choice, setChoice] = useState(existing?.choice ?? 'base')
  const [custom, setCustom] = useState(existing?.custom ?? '')
  const [note, setNote] = useState(existing?.note ?? '')
  const [message, setMessage] = useState('')
  const validOption =
    ['base', 'conjecture', 'question'].includes(choice) || d.witnesses.some(w => w.id === choice)
  return (
    <div className="col-stack">
      <h3>Quyết định văn bản</h3>
      <p>Trạng thái · {states[decisionState(l, existing)]}</p>
      <label>
        Cách xử lý
        <select value={validOption ? choice : ''} onChange={e => setChoice(e.target.value)}>
          {!validOption && <option value="">Chọn lại sau khi bản chép đã đổi</option>}
          <option value="base">Giữ bản nền · {l.base ?? GAP}</option>
          {d.witnesses.map(w => (
            <option value={w.id} key={w.id}>
              Theo {w.siglum} · {l.readings[w.id].text ?? GAP}
            </option>
          ))}
          <option value="conjecture">Đề nghị hiệu cải</option>
          <option value="question">Để ngỏ nghi vấn</option>
        </select>
      </label>
      {choice === 'conjecture' && (
        <label>
          Lời hiệu cải
          <input maxLength={240} value={custom} onChange={e => setCustom(e.target.value)} />
        </label>
      )}
      <label>
        Lý do biên tập
        <textarea rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} />
      </label>
      <div className="col-tools">
        <Button
          disabled={!validOption || (choice === 'conjecture' && !custom.trim())}
          onClick={() => {
            if (save(l, choice, custom, note, initial)) {
              setInitial(decide(d, l, choice, custom, note)?.decisions.find(r => r.key === l.key))
              setMessage('Đã ghi quyết định.')
            } else setMessage('Dữ liệu đã đổi. Mở lại vị trí rồi soát trước khi lưu.')
          }}
        >
          Ghi quyết định
        </Button>
        {initial && (
          <Button
            variant="ghost"
            onClick={() => {
              if (!clear(l.key, initial)) {
                setMessage('Quyết định đã đổi. Nạp quyết định mới nhất trước khi mở lại.')
                return
              }
              setMessage('Đã mở lại quyết định.')
              setInitial(undefined)
              setNote('')
              setCustom('')
              setChoice('base')
            }}
          >
            Mở lại quyết định
          </Button>
        )}
      </div>
      {JSON.stringify(initial) !== JSON.stringify(existing) && (
        <Button
          variant="outline"
          onClick={() => {
            setInitial(existing)
            setChoice(existing?.choice ?? 'base')
            setNote(existing?.note ?? '')
            setCustom(existing?.custom ?? '')
            setMessage('Đã nạp quyết định mới nhất.')
          }}
        >
          Nạp quyết định mới nhất
        </Button>
      )}
      <p role="status">{message}</p>
    </div>
  )
}
export function ReviewPanel({ d, loci, profile, onProfile, save, clear }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState('')
  const [diffId, setDiffId] = useState('')
  const list = useMemo(
    () => filterLoci(d, loci, profile, filter, query),
    [d, loci, profile, filter, query]
  )
  const selected = list.find(l => l.key === active) ?? list[0]
  const evidence = d.witnesses.find(w => w.id === diffId) ?? d.witnesses[0]
  const orphaned = d.decisions.filter(r => !loci.some(l => l.key === r.key))
  return (
    <section className="col-card col-stack">
      <h2>Đọc song song</h2>
      <div className="col-grid">
        <label>
          Cách so chữ
          <select value={profile} onChange={e => onProfile(e.target.value as Profile)}>
            {Object.entries(profileNames).map(([id, label]) => (
              <option value={id} key={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Lọc vị trí
          <select value={filter} onChange={e => setFilter(e.target.value as Filter)}>
            {Object.entries(filterNames).map(([id, label]) => (
              <option value={id} key={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tìm lời chép, số dòng hoặc lý do
          <input value={query} maxLength={100} onChange={e => setQuery(e.target.value)} />
        </label>
      </div>
      {!selected ? (
        <p>Không có vị trí phù hợp.</p>
      ) : (
        <>
          <div className="col-tools">
            <label>
              Vị trí đang đọc
              <select value={selected.key} onChange={e => setActive(e.target.value)}>
                {list.map(l => (
                  <option key={l.key} value={l.key}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <Button
              variant="outline"
              disabled={list.indexOf(selected) <= 0}
              onClick={() => setActive(list[list.indexOf(selected) - 1].key)}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              disabled={list.indexOf(selected) >= list.length - 1}
              onClick={() => setActive(list[list.indexOf(selected) + 1].key)}
            >
              Sau
            </Button>
          </div>
          <article className="col-locus">
            <h3>{selected.label}</h3>
            <Link href={'/full?line=' + selected.source}>Mở dòng nền {selected.source}</Link>
            <dl>
              <div>
                <dt>Bản nền</dt>
                <dd>{selected.base ?? GAP}</dd>
              </div>
              {d.witnesses.map(w => {
                const r = selected.readings[w.id]
                return (
                  <div key={w.id}>
                    <dt>
                      {w.siglum} · {r.row === null ? 'Vắng dòng' : 'hàng ' + r.row} ·{' '}
                      {kindNames[variantKind(selected.base, r.text)]}
                    </dt>
                    <dd>{r.text ?? GAP}</dd>
                  </div>
                )
              })}
            </dl>
          </article>
          <p>
            Các nhóm bản chép ·{' '}
            {groups(selected, d.witnesses, profile)
              .map(g => g.sigla.join(' + '))
              .join(' / ')}
          </p>
          {evidence && (
            <details>
              <summary>So từng chữ</summary>
              <label>
                Bản dùng để so chữ
                <select value={evidence.id} onChange={e => setDiffId(e.target.value)}>
                  {d.witnesses.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.siglum}
                    </option>
                  ))}
                </select>
              </label>
              <p>Gạch bỏ là chữ của bản nền, gạch dưới là chữ thêm của bản chép.</p>
              <p className="col-diff">
                {tokenDiff(selected.base, selected.readings[evidence.id].text).map((part, i) =>
                  part.kind === 'same' ? (
                    part.text
                  ) : part.kind === 'del' ? (
                    <del key={i}>{part.text}</del>
                  ) : (
                    <ins key={i}>{part.text}</ins>
                  )
                )}
              </p>
            </details>
          )}
          <DecisionEditor key={selected.key} d={d} l={selected} save={save} clear={clear} />
        </>
      )}
      {orphaned.length > 0 && (
        <details>
          <summary>Quyết định ở vị trí không còn trong đối chiếu ({orphaned.length})</summary>
          {orphaned.map(r => (
            <div className="col-tools" key={r.key}>
              <span>
                {r.key} · {r.note || r.custom || 'Không có ghi chú'}
              </span>
              <Button variant="ghost" onClick={() => clear(r.key, r)}>
                Bỏ quyết định cũ
              </Button>
            </div>
          ))}
        </details>
      )}
    </section>
  )
}
