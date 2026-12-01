'use client'

import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { downloadText } from '@/components/download-text'
import {
  catalogue,
  defaultFilters,
  patternCsv,
  rankPatterns,
  relativeGap,
  patternRange,
  wholePoem,
  type Filters,
  type Settings,
} from '@/lib/word-patterns'
import { PatternSettings } from './settings'
import { PatternDetails } from './pattern-details'

export function PatternEntry() {
  const params = useSearchParams()
  const range = patternRange(params.get('from'), params.get('to')) ?? wholePoem
  return (
    <PatternDesk
      key={range.start + '/' + range.end}
      initial={{ a: range, b: null, size: 2, hole: 0 }}
    />
  )
}
function PatternDesk({ initial }: { initial: Settings }) {
  const [settings, setSettings] = useState(initial)
  const [filters, setFilters] = useState(defaultFilters)
  const [selected, setSelected] = useState('')
  const [page, setPage] = useState(0)
  const report = useMemo(() => catalogue(settings), [settings])
  const ranked = useMemo(() => rankPatterns(report, filters), [report, filters])
  const chosen = ranked.find(row => row.phrase === selected) ?? ranked[0]
  const chunk = 8
  function goPage(next: number) {
    setPage(next)
    setSelected(ranked[next * chunk]?.phrase ?? '')
  }
  function inspect(phrase: string) {
    setSelected(phrase)
    requestAnimationFrame(() => document.getElementById('patterns-detail')?.focus())
  }
  function filter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters({ ...filters, [key]: value })
    setPage(0)
    setSelected('')
  }
  function apply(next: Settings) {
    setSettings(next)
    setSelected('')
    setPage(0)
    if (!next.b)
      setFilters(f => ({
        ...f,
        scope: 'any',
        rank: f.rank === 'gain' || f.rank === 'loss' ? 'count' : f.rank,
      }))
  }
  return (
    <div className="patterns-layout">
      <PatternSettings initial={initial} apply={apply} />
      <section className="patterns-card" aria-labelledby="patterns-ranks">
        <h2 id="patterns-ranks">Danh mục mẫu</h2>
        <p>
          Đoạn A có {report.windows.a} cửa sổ {settings.size} tiếng
          {settings.b ? `; đoạn B có ${report.windows.b} cửa sổ` : ''}. Cửa sổ là một vị trí có đủ
          số tiếng liên tiếp trong cùng dòng.
        </p>
        <div className="patterns-fields">
          <label>
            Lượt tối thiểu
            <select value={filters.count} onChange={e => filter('count', Number(e.target.value))}>
              {[1, 2, 3, 5, 10].map(n => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Số dòng khác nhau tối thiểu
            <select value={filters.lines} onChange={e => filter('lines', Number(e.target.value))}>
              {[1, 2, 3, 5, 10].map(n => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Mẫu chứa tiếng
            <input
              type="search"
              maxLength={40}
              placeholder="Ví dụ: người"
              value={filters.contains}
              onChange={e => filter('contains', e.target.value)}
            />
          </label>
          <label>
            Xếp danh mục
            <select
              value={filters.rank}
              onChange={e => filter('rank', e.target.value as Filters['rank'])}
            >
              <option value="count">Nhiều lượt nhất</option>
              <option value="coverage">Phủ nhiều dòng nhất</option>
              <option value="span">Trải xa nhất trong bản văn</option>
              {settings.b && (
                <>
                  <option value="gain">Nghiêng về A theo tần suất</option>
                  <option value="loss">Nghiêng về B theo tần suất</option>
                </>
              )}
            </select>
          </label>
          {settings.b && (
            <label>
              Phân bố giữa hai đoạn
              <select
                value={filters.scope}
                onChange={e => filter('scope', e.target.value as Filters['scope'])}
              >
                <option value="any">Cả danh mục</option>
                <option value="shared">Có ở cả A và B</option>
                <option value="a">Riêng A</option>
                <option value="b">Riêng B</option>
              </select>
            </label>
          )}
        </div>
        {settings.b && (
          <p className="patterns-note">
            Ngưỡng số lượt và số dòng phải cùng đạt trong ít nhất một đoạn. Hai đoạn được đếm riêng
            kể cả khi có dòng chung.
          </p>
        )}
        <h3 aria-live="polite">{ranked.length} mẫu phù hợp</h3>
        {!ranked.length && <p>Hạ ngưỡng số lượt hoặc mở rộng đoạn khảo sát.</p>}
        <ul className="patterns-results">
          {ranked.slice(page * chunk, (page + 1) * chunk).map(row => (
            <li key={row.phrase}>
              <button
                className="patterns-choice"
                aria-pressed={row.phrase === chosen?.phrase}
                onClick={() => inspect(row.phrase)}
              >
                <strong>{row.phrase}</strong>
                <span>
                  A · {row.a.hits.length} lượt / {row.a.covered} dòng
                </span>
                {settings.b && (
                  <span>
                    B · {row.b.hits.length} lượt / {row.b.covered} dòng · Chênh A−B{' '}
                    {relativeGap(row, report.windows)?.toLocaleString('vi', {
                      maximumFractionDigits: 2,
                    }) ?? '—'}{' '}
                    / 1.000 cửa sổ
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="patterns-row">
          {ranked.length > chunk && (
            <>
              <button
                className="button secondary"
                disabled={page === 0}
                onClick={() => goPage(page - 1)}
              >
                Trang trước
              </button>
              <span>
                Trang {page + 1}/{Math.ceil(ranked.length / chunk)}
              </span>
              <button
                className="button secondary"
                disabled={(page + 1) * chunk >= ranked.length}
                onClick={() => goPage(page + 1)}
              >
                Trang sau
              </button>
            </>
          )}
          <button
            className="button secondary"
            disabled={!ranked.length}
            onClick={() =>
              downloadText(
                patternCsv(ranked, report),
                'mau-tu-truyen-kieu.csv',
                'text/csv;charset=utf-8'
              )
            }
          >
            Tải danh mục CSV
          </button>
        </div>
      </section>
      {chosen && (
        <PatternDetails
          key={[
            settings.a.start,
            settings.a.end,
            settings.b?.start,
            settings.b?.end,
            settings.hole,
            chosen.phrase,
          ].join(':')}
          row={chosen}
          report={report}
        />
      )}
    </div>
  )
}
