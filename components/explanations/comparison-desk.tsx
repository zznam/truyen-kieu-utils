'use client'

import { useRef, useState } from 'react'
import { downloadText } from '@/components/download-text'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  addDossier,
  COMPARISON_FILE_BYTES,
  COMPARISON_KEY,
  comparisonFile,
  comparisonLanding,
  dossierTitle,
  editDossier,
  emptyComparison,
  MAX_DOSSIERS,
  MAX_EVIDENCE,
  parseComparison,
  pinSource,
  readComparisonFile,
  removeDossier,
  TITLE_LIMIT,
  type ComparisonDossier,
  type EditDossier,
} from '@/lib/explanation-comparison'
import { comparisonReport, printableComparison } from '@/lib/explanation-comparison-report'
import { localDay } from '@/lib/gamification'
import type { ReadingRange } from '@/lib/reading-room'
import { ComparisonEvidencePanel } from './comparison-evidence'
import { ComparisonFindings } from './comparison-findings'
import { ComparisonSources } from './comparison-sources'

const panels = {
  sources: 'Bảng nguồn',
  evidence: 'Dẫn chứng',
  findings: 'Nhận định',
  export: 'Xuất hồ sơ',
} as const

export function ComparisonDesk({ landing }: { landing: ReturnType<typeof comparisonLanding> }) {
  const { state, ready, storageAvailable, update } = useLocalStore(
    COMPARISON_KEY,
    emptyComparison,
    parseComparison
  )
  const [previewRange, setPreviewRange] = useState(landing.range)
  const [selection, setSelection] = useState<string | null | undefined>(undefined)
  const [panel, setPanel] = useState<keyof typeof panels>('sources')
  const [incoming, setIncoming] = useState<ComparisonDossier | null>(null)
  const [status, setStatus] = useState('')
  const fileRequest = useRef(0)
  const active = selection === undefined ? (landing.explicit ? null : state.active) : selection
  const dossier = state.dossiers.find(item => item.id === active)
  const range = dossier?.range ?? previewRange
  const full = state.dossiers.length >= MAX_DOSSIERS
  const edit: EditDossier = recipe => {
    if (!dossier) return false
    return update(current => editDossier(current, dossier.id, recipe))
  }

  function select(id: string | null) {
    setSelection(id)
    setPanel('sources')
    if (id) {
      update(current =>
        current.active !== id && current.dossiers.some(item => item.id === id)
          ? { ...current, active: id }
          : current
      )
    }
  }

  function openNew(draft: ComparisonDossier) {
    if (!update(current => addDossier(current, draft))) {
      setStatus('Chưa thêm được hồ sơ. Kiểm tra số hồ sơ đang lưu.')
      return false
    }
    setSelection(draft.id)
    setPanel('sources')
    return true
  }

  function create() {
    if (
      openNew({
        id: crypto.randomUUID(),
        title: '',
        createdOn: localDay(),
        range,
        evidence: [],
        findings: [],
      })
    ) {
      setStatus('Đã mở hồ sơ mới.')
    }
  }

  function duplicate() {
    if (!dossier) return
    const suffix = ' · bản sao'
    const title = dossierTitle(dossier).slice(0, TITLE_LIMIT - suffix.length) + suffix
    if (openNew({ ...dossier, id: crypto.randomUUID(), title, createdOn: localDay() })) {
      setStatus('Đã tạo bản sao độc lập.')
    }
  }

  function setRange(next: ReadingRange) {
    if (dossier) {
      edit(current => ({ ...current, range: next }))
    } else {
      setPreviewRange(next)
    }
  }

  async function readFile(file: File) {
    const request = ++fileRequest.current
    setIncoming(null)
    setStatus('')
    try {
      const parsed =
        file.size <= COMPARISON_FILE_BYTES
          ? readComparisonFile(JSON.parse(await file.text()))
          : null
      if (request !== fileRequest.current) return
      if (parsed) {
        setIncoming(parsed)
        return
      }
    } catch {
      // The current dossiers stay available if a file cannot be opened.
    }
    if (request === fileRequest.current) setStatus('Tệp hồ sơ không hợp lệ.')
  }

  return (
    <section className="explanation-stack" aria-labelledby="comparison-title">
      <div>
        <h2 id="comparison-title">Đối chiếu lời giải</h2>
        <p>Đọc cùng một dòng qua bản văn, diễn nghĩa biên soạn và chú giải năm 1911.</p>
      </div>
      {landing.invalid && (
        <p role="status">
          Liên kết chứa dòng hoặc chú thích không hợp lệ. Bạn có thể chọn lại đoạn.
        </p>
      )}
      {!storageAvailable && (
        <p role="status">
          Trình duyệt chưa lưu được hồ sơ. Bạn vẫn có thể làm việc và tải bản sao trong phiên này.
        </p>
      )}
      <section className="explanation-card explanation-stack" aria-labelledby="comparison-shelf">
        <h3 id="comparison-shelf">Hồ sơ trong trình duyệt</h3>
        <div className="explanation-filters">
          <label>
            Mở hồ sơ
            <select
              disabled={!ready}
              value={dossier?.id ?? ''}
              onChange={event => select(event.target.value || null)}
            >
              <option value="">Xem đoạn trước khi lưu</option>
              {state.dossiers.map(item => (
                <option value={item.id} key={item.id}>
                  {dossierTitle(item)} · {item.createdOn}
                </option>
              ))}
            </select>
          </label>
          {dossier && (
            <label>
              Tên hồ sơ
              <input
                maxLength={TITLE_LIMIT}
                placeholder={dossierTitle({ ...dossier, title: '' })}
                value={dossier.title}
                onChange={event => {
                  const title = event.target.value
                  edit(current => ({ ...current, title }))
                }}
              />
            </label>
          )}
        </div>
        <div className="explanation-actions">
          <button className="button secondary" disabled={!ready || full} onClick={create}>
            Tạo hồ sơ từ đoạn này
          </button>
          {dossier && (
            <>
              <button className="button secondary" disabled={full} onClick={duplicate}>
                Nhân bản hồ sơ
              </button>
              <DeleteDossier
                key={dossier.id}
                remove={() => {
                  update(current => removeDossier(current, dossier.id))
                  select(null)
                  setPreviewRange(range)
                  setStatus('Đã xóa hồ sơ.')
                }}
              />
            </>
          )}
        </div>
        {full && <p>Đã lưu tối đa {MAX_DOSSIERS} hồ sơ.</p>}
        {!dossier && <p>Chọn hoặc tạo hồ sơ để ghim dẫn chứng và viết nhận định.</p>}
        <label className="explanation-file">
          Mở bản sao hồ sơ JSON
          <input
            type="file"
            accept=".json,application/json"
            disabled={!ready}
            onChange={event => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void readFile(file)
            }}
          />
        </label>
        {incoming && (
          <div className="explanation-stack">
            <p>
              {dossierTitle(incoming)} · dòng {incoming.range.start}–{incoming.range.end} ·{' '}
              {incoming.evidence.length} dẫn chứng · {incoming.findings.length} nhận định
            </p>
            <div className="explanation-actions">
              <button
                className="button primary"
                disabled={full}
                onClick={() => {
                  if (openNew({ ...incoming, id: crypto.randomUUID() })) {
                    setIncoming(null)
                    setStatus('Đã nhập thành một hồ sơ riêng.')
                  }
                }}
              >
                Nhập thành hồ sơ riêng
              </button>
              <button className="text-button" onClick={() => setIncoming(null)}>
                Hủy nhập
              </button>
            </div>
          </div>
        )}
        {status && <p role="status">{status}</p>}
      </section>
      {dossier && (
        <nav className="comparison-panels explanation-actions" aria-label="Nội dung đối chiếu">
          {Object.entries(panels).map(([value, label]) => (
            <button
              className="button secondary"
              key={value}
              aria-pressed={panel === value}
              onClick={() => setPanel(value as keyof typeof panels)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      {(!dossier || panel === 'sources') && (
        <ComparisonSources
          key={dossier?.id ?? 'preview'}
          range={range}
          onRange={setRange}
          note={landing.note}
          pin={{
            enabled: !!dossier && dossier.evidence.length < MAX_EVIDENCE,
            pinned: new Set(dossier?.evidence.map(item => item.source)),
            add: id => edit(current => pinSource(current, id)),
          }}
        />
      )}
      {dossier && panel === 'evidence' && (
        <ComparisonEvidencePanel key={dossier.id} dossier={dossier} edit={edit} />
      )}
      {dossier && panel === 'findings' && <ComparisonFindings dossier={dossier} edit={edit} />}
      {dossier && panel === 'export' && <ComparisonExports key={dossier.id} dossier={dossier} />}
    </section>
  )
}

function DeleteDossier({ remove }: { remove: () => void }) {
  const [confirm, setConfirm] = useState(false)
  return confirm ? (
    <>
      <button className="button secondary" onClick={remove}>
        Xác nhận xóa hồ sơ
      </button>
      <button className="text-button" onClick={() => setConfirm(false)}>
        Hủy xóa
      </button>
    </>
  ) : (
    <button className="text-button" onClick={() => setConfirm(true)}>
      Xóa hồ sơ
    </button>
  )
}

function ComparisonExports({ dossier }: { dossier: ComparisonDossier }) {
  const [includeFindings, setIncludeFindings] = useState(false)
  return (
    <section className="explanation-card explanation-stack" aria-labelledby="comparison-export">
      <div>
        <h3 id="comparison-export">Tải hồ sơ đối chiếu</h3>
        <p>Báo cáo có tên hồ sơ và dẫn chứng có nguồn. Ghi chú riêng chỉ có trong bản sao JSON.</p>
      </div>
      <label>
        <input
          type="checkbox"
          checked={includeFindings}
          onChange={event => setIncludeFindings(event.target.checked)}
        />{' '}
        Đưa nhận định của tôi vào báo cáo
      </label>
      <div className="explanation-actions">
        <button
          className="button secondary"
          onClick={() =>
            downloadText(
              comparisonReport(dossier, includeFindings),
              'doi-chieu-kieu.txt',
              'text/plain'
            )
          }
        >
          Tải báo cáo văn bản
        </button>
        <button
          className="button secondary"
          onClick={() =>
            downloadText(
              printableComparison(dossier, includeFindings),
              'doi-chieu-kieu.html',
              'text/html'
            )
          }
        >
          Tải bản HTML để in
        </button>
        <button
          className="button secondary"
          onClick={() =>
            downloadText(comparisonFile(dossier), 'ho-so-doi-chieu-kieu.json', 'application/json')
          }
        >
          Tải bản sao riêng JSON
        </button>
      </div>
    </section>
  )
}
