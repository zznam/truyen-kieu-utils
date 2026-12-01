'use client'

import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { downloadText } from '@/components/download-text'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  queryIssue,
  readQuery,
  researchCsv,
  researchPath,
  searchCorpus,
  sortedHits,
  type ResearchQuery,
  type ResearchSort,
  type ConcordanceOrder,
} from '@/lib/research'
import {
  emptyShelf,
  evidenceText,
  parseShelf,
  pinEvidence,
  saveEvidenceNote,
  SHELF_KEY,
  SHELF_LIMIT,
} from '@/lib/research-shelf'
import { ConcordanceList } from './concordance-list'
import { QueryForm } from './query-form'
import { ResultsPanel } from './results-panel'
import { Statistics } from './statistics'
import { EvidencePanel } from './evidence-panel'

export function ResearchDesk() {
  const params = useSearchParams()
  const [draft, setDraft] = useState(() => readQuery(new URLSearchParams(params.toString())))
  const [applied, setApplied] = useState(draft)
  const [issue, setIssue] = useState(() => queryIssue(draft))
  const [tab, setTab] = useState('results')
  const [sort, setSort] = useState<ResearchSort>('source')
  const [radius, setRadius] = useState(2)
  const [page, setPage] = useState(1)
  const [kwicGroup, setKwicGroup] = useState<'a' | 'b'>('a')
  const [kwicOrder, setKwicOrder] = useState<ConcordanceOrder>('source')
  const [kwicPage, setKwicPage] = useState(1)
  const [filter, setFilter] = useState('')
  const [feedback, setFeedback] = useState('')
  const [copyFallback, setCopyFallback] = useState('')
  const store = useLocalStore(SHELF_KEY, emptyShelf, parseShelf)
  const result = useMemo(() => searchCorpus(applied), [applied])
  const hits = useMemo(() => sortedHits(result.hits, sort), [result, sort])
  // Distribution bins span all eligible source positions, including lines without a hit.
  const firstBin = result.bins[0]
  const lastBin = result.bins.at(-1)
  const patternsLink =
    (applied.from || applied.to) && firstBin && lastBin
      ? `/word-patterns?from=${firstBin.from}&to=${lastBin.to}`
      : '/word-patterns'
  function apply(query: ResearchQuery) {
    const problem = queryIssue(query)
    setIssue(problem)
    if (problem) return
    setApplied(query)
    setDraft(query)
    setPage(1)
    setKwicPage(1)
    setTab('results')
    setFeedback('')
    setCopyFallback('')
    window.history.replaceState(null, '', researchPath(query))
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyFallback('')
      setFeedback('Đã sao chép.')
    } catch {
      setFeedback('Chọn văn bản dưới đây để sao chép thủ công.')
      setCopyFallback(text)
    }
  }
  return (
    <div className="shell page-content research-desk">
      <header className="page-heading">
        <h1>Bàn tra cứu Kiều</h1>
        <p>
          Tìm từng tiếng, đối chiếu hai cụm và lưu dẫn chứng từ bản Truyện Kiều của Nguyễn Du trong
          ứng dụng.
        </p>
        <Link className="text-link" href={patternsLink}>
          Khảo sát các mẫu từ lặp ↗
        </Link>
      </header>
      <div className="research-layout">
        <aside>
          <QueryForm
            draft={draft}
            onChange={setDraft}
            onSubmit={() => apply(draft)}
            issue={issue}
          />
        </aside>
        <div className="research-body">
          <Tabs value={tab} onValueChange={setTab}>
            <div className="research-nav">
              <TabsList aria-label="Bàn tra cứu">
                <TabsTrigger value="results">Kết quả</TabsTrigger>
                <TabsTrigger value="kwic">Từng lượt</TabsTrigger>
                <TabsTrigger value="stats">Thống kê</TabsTrigger>
                <TabsTrigger value="shelf">Sổ dẫn chứng</TabsTrigger>
              </TabsList>
              <Button
                variant="ghost"
                onClick={() => copy(window.location.origin + researchPath(applied))}
              >
                Chép liên kết tra cứu
              </Button>
            </div>
            {!store.storageAvailable && store.ready && (
              <p role="status">
                Sổ dẫn chứng đang được giữ trong phiên này. Bạn có thể xuất sổ trước khi rời trang.
              </p>
            )}
            <p role="status">{feedback}</p>
            {copyFallback && (
              <label>
                Văn bản để sao chép
                <textarea
                  readOnly
                  value={copyFallback}
                  onFocus={event => event.currentTarget.select()}
                />
              </label>
            )}
            <TabsContent value="results">
              <ResultsPanel
                query={applied}
                hits={hits}
                sort={sort}
                page={page}
                setPage={setPage}
                setSort={value => {
                  setSort(value)
                  setPage(1)
                }}
                radius={radius}
                setRadius={setRadius}
                shelf={store.state}
                ready={store.ready}
                copy={copy}
                pin={id => {
                  const added = store.update(shelf => pinEvidence(shelf, id))
                  setFeedback(
                    added
                      ? 'Đã thêm vào sổ dẫn chứng.'
                      : 'Sổ đã có dòng này hoặc đã đủ ' + SHELF_LIMIT + ' dòng.'
                  )
                }}
                exportRows={() =>
                  downloadText(
                    researchCsv(hits, applied),
                    'kieu-tra-cuu.csv',
                    'text/csv;charset=utf-8'
                  )
                }
              />
            </TabsContent>
            <TabsContent value="kwic">
              <ConcordanceList
                hits={result.hits}
                group={kwicGroup}
                order={kwicOrder}
                page={kwicPage}
                compare={!!applied.b.trim()}
                setGroup={v => {
                  setKwicGroup(v)
                  setKwicPage(1)
                }}
                setOrder={v => {
                  setKwicOrder(v)
                  setKwicPage(1)
                }}
                setPage={setKwicPage}
              />
            </TabsContent>
            <TabsContent value="stats" forceMount className="research-stats-tab">
              <Statistics
                result={result}
                query={applied}
                zoom={(from, to) => apply({ ...applied, from: String(from), to: String(to) })}
              />
            </TabsContent>
            <TabsContent value="shelf">
              <EvidencePanel
                shelf={store.state}
                filter={filter}
                onFilter={setFilter}
                onNote={(id, note) => store.update(shelf => saveEvidenceNote(shelf, id, note))}
                onRemove={id =>
                  store.update(shelf => ({
                    ...shelf,
                    items: shelf.items.filter(item => item.id !== id),
                  }))
                }
                onExport={() =>
                  downloadText(
                    evidenceText(store.state),
                    'kieu-dan-chung.txt',
                    'text/plain;charset=utf-8'
                  )
                }
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
