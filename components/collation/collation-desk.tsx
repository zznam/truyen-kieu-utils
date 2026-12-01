'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { excerpt } from '@/lib/reading-room'
import { buildLoci, type Locus, type Profile, type Witness } from '@/lib/collation-align'
import {
  addDossier,
  CASE_LIMIT,
  COLLATION_KEY,
  decide,
  editDossier,
  emptyCollation,
  newDossier,
  parseCollation,
  WITNESS_LIMIT,
  writeWitness,
  type Decision,
  type Dossier,
} from '@/lib/collation'
import { WitnessEditor } from './witness-editor'
import { ReviewPanel } from './review-panel'
import { ApparatusPanel } from './apparatus-panel'

type Edit = (fn: (d: Dossier) => Dossier) => boolean
function DossierDesk({ d, edit }: { d: Dossier; edit: Edit }) {
  const [witnessId, setWitnessId] = useState('new')
  const [tab, setTab] = useState('witnesses')
  const [profile, setProfile] = useState<Profile>('diplomatic')
  const base = useMemo(() => excerpt({ start: d.start, end: d.end }), [d.start, d.end])
  const loci = useMemo(() => buildLoci(base, d.witnesses), [base, d.witnesses])
  const selected = d.witnesses.find(w => w.id === witnessId)
  function save(w: Witness, expected?: Witness) {
    const ok = edit(latest => {
      const stored = latest.witnesses.find(entry => entry.id === w.id)
      if (JSON.stringify(stored) !== JSON.stringify(expected)) return latest
      return writeWitness(latest, w) ?? latest
    })
    if (ok) setWitnessId(w.id)
    return ok
  }
  function choose(l: Locus, choice: string, custom: string, note: string, expected?: Decision) {
    return edit(latest => {
      const current = buildLoci(excerpt(latest), latest.witnesses).find(row => row.key === l.key)
      if (
        !current ||
        JSON.stringify(current.readings) !== JSON.stringify(l.readings) ||
        JSON.stringify(latest.decisions.find(r => r.key === l.key)) !== JSON.stringify(expected)
      )
        return latest
      return decide(latest, current, choice, custom, note) ?? latest
    })
  }
  return (
    <div className="col-dossier col-stack">
      <header>
        <h2>{d.title}</h2>
        <p>
          Nguyễn Du, Truyện Kiều · dòng {d.start}–{d.end} theo bản trong ứng dụng
        </p>
        <Link
          className="text-link"
          target="_blank"
          rel="noopener noreferrer"
          href={`/facsimiles?from=${d.start}&to=${d.end}`}
        >
          Đối chiếu đoạn nền với ảnh trang sách ↗
        </Link>
      </header>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Công việc khảo dị">
          <TabsTrigger value="witnesses">Bản chép</TabsTrigger>
          <TabsTrigger disabled={!d.witnesses.length} value="review">
            Đối chiếu
          </TabsTrigger>
          <TabsTrigger disabled={!d.witnesses.length} value="apparatus">
            Xuất bản
          </TabsTrigger>
        </TabsList>
        <TabsContent forceMount value="witnesses" className="col-tab">
          <label>
            Chọn bản chép
            <select value={selected?.id ?? 'new'} onChange={e => setWitnessId(e.target.value)}>
              <option value="new">
                Thêm bản chép ({d.witnesses.length}/{WITNESS_LIMIT})
              </option>
              {d.witnesses.map(w => (
                <option value={w.id} key={w.id}>
                  {w.siglum} · {w.citation || 'Chưa ghi nguồn'}
                </option>
              ))}
            </select>
          </label>
          {selected || d.witnesses.length < WITNESS_LIMIT ? (
            <WitnessEditor
              key={selected?.id ?? 'new'}
              d={d}
              original={selected}
              save={save}
              remove={w => {
                if (!window.confirm('Xóa bản chép ' + w.siglum + ' khỏi hồ sơ?')) return
                const ok = edit(latest =>
                  JSON.stringify(latest.witnesses.find(x => x.id === w.id)) === JSON.stringify(w)
                    ? { ...latest, witnesses: latest.witnesses.filter(x => x.id !== w.id) }
                    : latest
                )
                if (ok) setWitnessId('new')
              }}
            />
          ) : (
            <p>Hồ sơ đã có đủ bốn bản chép.</p>
          )}
        </TabsContent>
        <TabsContent forceMount value="review" className="col-tab">
          <ReviewPanel
            d={d}
            loci={loci}
            profile={profile}
            onProfile={setProfile}
            save={choose}
            clear={(key, expected) =>
              edit(latest =>
                JSON.stringify(expected) ===
                JSON.stringify(latest.decisions.find(r => r.key === key))
                  ? { ...latest, decisions: latest.decisions.filter(r => r.key !== key) }
                  : latest
              )
            }
          />
        </TabsContent>
        <TabsContent forceMount value="apparatus" className="col-tab">
          <ApparatusPanel d={d} loci={loci} profile={profile} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
export function CollationDesk() {
  const hint = useSuggestedExcerpt()
  const store = useLocalStore(COLLATION_KEY, emptyCollation, parseCollation)
  const [title, setTitle] = useState('')
  const [from, setFrom] = useState(() => String(hint?.start ?? 1))
  const [to, setTo] = useState(() => String(hint?.end ?? 4))
  const [active, setActive] = useState('')
  const [error, setError] = useState('')
  const d = store.state.cases.find(item => item.id === active) ?? store.state.cases[0]
  function create() {
    const item = newDossier(title, { start: Number(from), end: Number(to) }, crypto.randomUUID())
    if (!item) {
      setError('Đặt tên hồ sơ và chọn 1–40 dòng liên tiếp trong bản văn.')
      return
    }
    if (!store.update(book => addDossier(book, item))) {
      setError('Đã đạt giới hạn sáu hồ sơ.')
      return
    }
    setActive(item.id)
    setError('')
    setTitle('')
  }
  return (
    <div className="shell page-content collation-desk">
      <header className="page-heading">
        <h1>Bàn đối chiếu dị bản</h1>
        <p>
          Đặt các bản chép cạnh văn bản Truyện Kiều của Nguyễn Du, xét chỗ dị đồng và lập bảng khảo
          dị.
        </p>
      </header>
      {!store.storageAvailable && store.ready && (
        <p role="status">
          Hồ sơ được giữ trong phiên này. Bạn có thể tải bản xuất trước khi rời trang.
        </p>
      )}
      <div className="col-layout">
        <aside className="col-card col-stack">
          <h2>Hồ sơ khảo dị</h2>
          {d && (
            <label>
              Hồ sơ đang mở
              <select value={d.id} onChange={e => setActive(e.target.value)}>
                {store.state.cases.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <form
            className="col-stack"
            onSubmit={e => {
              e.preventDefault()
              create()
            }}
          >
            <label>
              Tên hồ sơ mới
              <input
                required
                maxLength={80}
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </label>
            <div className="col-grid">
              <label>
                Từ dòng
                <input
                  type="number"
                  min="1"
                  required
                  value={from}
                  onChange={e => setFrom(e.target.value)}
                />
              </label>
              <label>
                Đến dòng
                <input
                  type="number"
                  min="1"
                  required
                  value={to}
                  onChange={e => setTo(e.target.value)}
                />
              </label>
            </div>
            <Button disabled={!store.ready || store.state.cases.length >= CASE_LIMIT}>
              Tạo hồ sơ
            </Button>
          </form>
          {error && <p role="alert">{error}</p>}
          {d && (
            <Button
              variant="ghost"
              onClick={() => {
                if (
                  window.confirm(
                    'Xóa hồ sơ “' + d.title + '” cùng bản chép và quyết định biên tập?'
                  )
                )
                  store.update(book => ({ ...book, cases: book.cases.filter(c => c.id !== d.id) }))
              }}
            >
              Xóa hồ sơ đang mở
            </Button>
          )}
        </aside>
        {d ? (
          <DossierDesk
            key={d.id}
            d={d}
            edit={fn => store.update(book => editDossier(book, d.id, fn))}
          />
        ) : (
          <section className="col-card">
            <h2>Chọn đoạn làm bản nền</h2>
            <p>Tạo hồ sơ rồi nhập lời chép và nguồn của từng bản cần so sánh.</p>
          </section>
        )}
      </div>
    </div>
  )
}
