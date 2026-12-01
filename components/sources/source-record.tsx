'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  MAX_SOURCES,
  sourceGaps,
  sourceKinds,
  stages,
  verdicts,
  type EditSource,
  type Source,
} from '@/lib/bibliography'
import { comparisonRows, referenceLine, shortReference } from '@/lib/bibliography-export'
import { EvidenceCards, type SlipDraft } from './evidence-cards'

export function SourceRecord({
  source,
  others,
  edit,
  editMeta,
  newEdition,
  remove,
  draft,
  changeDraft,
  notify,
}: {
  source: Source
  others: Source[]
  edit: EditSource
  editMeta: () => void
  newEdition: () => void
  remove: () => void
  draft: SlipDraft
  changeDraft: (changes: Partial<SlipDraft>) => void
  notify: (message: string) => void
}) {
  const [peerId, setPeerId] = useState('')
  const [onlyDiff, setOnlyDiff] = useState(false)
  const [locator, setLocator] = useState('')
  const peer = others.find(s => s.id === peerId)
  const gaps = sourceGaps(source)
  const short = shortReference(source, locator)
  const rows = peer ? comparisonRows(source, peer).filter(([, a, b]) => !onlyDiff || a !== b) : []
  return (
    <>
      <section className="bs-panel">
        <small>{sourceKinds[source.meta.kind]}</small>
        <h2>{source.meta.title}</h2>
        <p className="bs-reference">{referenceLine(source)}</p>
        {source.meta.url && (
          <a className="text-link" href={source.meta.url} target="_blank" rel="noreferrer">
            Mở tài liệu trực tuyến
          </a>
        )}
        {!!gaps.length && <p>Cần bổ sung: {gaps.join(', ')}.</p>}
        <div className="bs-actions">
          <Button variant="outline" onClick={editMeta}>
            Sửa thông tin nguồn
          </Button>
          <Button
            variant="outline"
            disabled={others.length + 1 >= MAX_SOURCES}
            onClick={newEdition}
          >
            Lập ấn bản khác
          </Button>
          <Button variant="ghost" onClick={remove}>
            Xóa nguồn
          </Button>
        </div>
        <details>
          <summary>Dẫn nguồn trong bài viết</summary>
          <label>
            Vị trí muốn dẫn
            <input
              value={locator}
              maxLength={80}
              onChange={e => setLocator(e.target.value)}
              placeholder="tr. 12"
            />
          </label>
          <p className="bs-reference">{short}</p>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(short)
                notify('Đã sao chép dẫn nguồn.')
              } catch {
                notify('Hãy chọn dòng dẫn nguồn ở trên để sao chép.')
              }
            }}
          >
            Chép dẫn nguồn ngắn
          </Button>
        </details>
      </section>
      <section className="bs-panel">
        <h2>Hồ sơ đọc</h2>
        <div className="bs-fields">
          <label>
            Tiến độ đọc
            <select
              value={source.status}
              onChange={e => edit(s => ({ ...s, status: e.target.value as Source['status'] }))}
            >
              {Object.entries(stages).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            Đánh giá độ tin cậy
            <select
              value={source.verdict}
              onChange={e => edit(s => ({ ...s, verdict: e.target.value as Source['verdict'] }))}
            >
              {Object.entries(verdicts).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Căn cứ đánh giá
          <textarea
            rows={2}
            maxLength={800}
            value={source.evaluation}
            onChange={e => edit(s => ({ ...s, evaluation: e.target.value }))}
            placeholder="Tác giả dựa vào tư liệu nào? Điều gì còn phải kiểm chứng?"
          />
        </label>
        <label>
          Dấu tìm lại tài liệu
          <input
            maxLength={180}
            value={source.shelfmark}
            onChange={e => edit(s => ({ ...s, shelfmark: e.target.value }))}
            placeholder="Ký hiệu thư viện, tủ sách hoặc tên thư mục…"
          />
        </label>
      </section>
      <EvidenceCards
        source={source}
        edit={edit}
        draft={draft}
        changeDraft={changeDraft}
        notify={notify}
      />
      {others.length > 0 && (
        <section className="bs-panel">
          <h2>Đối chiếu ấn bản</h2>
          <label>
            Nguồn để so sánh
            <select value={peer?.id ?? ''} onChange={e => setPeerId(e.target.value)}>
              <option value="">Chọn nguồn khác</option>
              {others.map(s => (
                <option key={s.id} value={s.id}>
                  {[s.meta.title, s.meta.edition, s.meta.year].filter(Boolean).join(' · ')}
                </option>
              ))}
            </select>
          </label>
          {peer && (
            <>
              <label className="bs-checkbox">
                <input
                  type="checkbox"
                  checked={onlyDiff}
                  onChange={e => setOnlyDiff(e.target.checked)}
                />
                Chỉ xem điểm khác nhau
              </label>
              {rows.length ? (
                <table>
                  <caption>
                    {source.meta.title} và {peer.meta.title}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Thông tin</th>
                      <th scope="col">Nguồn đang mở</th>
                      <th scope="col">Nguồn đối chiếu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([label, a, b]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{a || '—'}</td>
                        <td>{b || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>Các thông tin thư mục giống nhau.</p>
              )}
            </>
          )}
        </section>
      )}
    </>
  )
}
