'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { SnapshotEntry } from '@/lib/data-center'
import { dataGroups, dataStores, storeByKey } from '@/lib/data-center-registry'
import { normalize } from '@/lib/kieu'

type Scope = 'all' | 'populated' | 'valid' | 'attention' | 'empty'
type Selection = Map<string, string>
type BackupPanelProps = {
  inventory: SnapshotEntry[] | null
  selection: Selection
  onSelect: (selection: Selection) => void
  onRefresh: () => void
  onBackup: () => void
  onKeepOriginal: (key: string, raw: string) => void
}

const amounts = new Intl.NumberFormat('vi', { maximumFractionDigits: 1 })
export function sizeLabel(bytes: number) {
  return bytes >= 1024 ? `${amounts.format(bytes / 1024)} KB` : `${bytes} B`
}

function needsAttention(entry: SnapshotEntry) {
  return entry.status !== 'empty' && entry.status !== 'valid'
}

function matchesScope(entry: SnapshotEntry, scope: Scope) {
  if (scope === 'all') return true
  if (scope === 'populated') return typeof entry.raw === 'string'
  if (scope === 'attention') return needsAttention(entry)
  return entry.status === scope
}

function statusLabel(entry: SnapshotEntry) {
  switch (entry.status) {
    case 'unavailable':
      return 'Không thể truy cập. Hãy kiểm tra quyền lưu dữ liệu của trình duyệt.'
    case 'empty':
      return 'Chưa có dữ liệu'
    case 'damaged':
      return `Không đọc được JSON · ${sizeLabel(entry.bytes)}`
    case 'unsupported':
      return `Dữ liệu chưa tương thích · ${sizeLabel(entry.bytes)}`
    case 'valid':
      return sizeLabel(entry.bytes)
  }
}

export function BackupPanel({
  inventory,
  selection,
  onSelect,
  onRefresh,
  onBackup,
  onKeepOriginal,
}: BackupPanelProps) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [scope, setScope] = useState<Scope>('all')

  const term = normalize(query.trim())
  const stores = inventory ?? []
  const stored = stores.filter(entry => matchesScope(entry, 'populated'))
  const visible = stores.filter(entry => {
    const store = storeByKey.get(entry.key)!
    return (
      matchesScope(entry, scope) &&
      (!group || store.group === group) &&
      normalize(store.name).includes(term)
    )
  })
  const selected = stores.filter(entry => entry.value && selection.get(entry.key) === entry.raw)
  const selectedBytes = selected.reduce((sum, entry) => sum + entry.bytes, 0)
  const hidden = selected.filter(item => !visible.includes(item))
  const health = [
    { id: 'valid', label: 'Sẵn sàng' },
    { id: 'attention', label: 'Cần kiểm tra' },
    { id: 'empty', label: 'Còn trống' },
  ] as const

  function clearFilters() {
    setScope('all')
    setQuery('')
    setGroup('')
  }

  function selectVisible() {
    const next = new Map(selection)
    for (const entry of visible) if (entry.status === 'valid') next.set(entry.key, entry.raw)
    onSelect(next)
  }

  return (
    <section className="source-panel source-stack" aria-labelledby="backup-heading">
      <div>
        <h2 id="backup-heading" tabIndex={-1}>
          Sao lưu từ trình duyệt
        </h2>
        {inventory ? (
          <p>
            {stored.length} mục có dữ liệu ·{' '}
            {sizeLabel(stored.reduce((sum, entry) => sum + entry.bytes, 0))}
          </p>
        ) : (
          <p>Đang kiểm tra kho dữ liệu…</p>
        )}
      </div>
      <div className="store-health" role="group" aria-label="Lọc theo tình trạng">
        {health.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            disabled={!inventory}
            aria-pressed={scope === id}
            onClick={() => setScope(scope === id ? 'all' : id)}
          >
            <strong>
              {inventory ? stores.filter(entry => matchesScope(entry, id)).length : '…'}
            </strong>
            {label}
          </button>
        ))}
      </div>
      <div className="source-grid source-grid-two">
        <label>
          Tìm kho dữ liệu
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <label>
          Nhóm công cụ
          <select value={group} onChange={event => setGroup(event.target.value)}>
            <option value="">Mọi nhóm</option>
            {dataGroups.map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="source-actions">
        <label className="source-check">
          <input
            type="checkbox"
            checked={scope === 'populated'}
            onChange={event => setScope(event.target.checked ? 'populated' : 'all')}
          />
          Chỉ hiện mục có dữ liệu
        </label>
        {(scope !== 'all' || query || group) && (
          <button className="text-button" onClick={clearFilters}>
            Xóa bộ lọc
          </button>
        )}
      </div>
      <div className="source-actions">
        <button
          type="button"
          className="text-button"
          disabled={!visible.some(entry => entry.value && !selection.has(entry.key))}
          onClick={selectVisible}
        >
          Chọn mục hợp lệ đang hiện
        </button>
        <button
          type="button"
          className="text-button"
          disabled={!selection.size}
          onClick={() => onSelect(new Map())}
        >
          Bỏ chọn sao lưu
        </button>
        <button type="button" className="text-button" onClick={onRefresh}>
          Kiểm tra lại
        </button>
      </div>
      <div>
        <button
          type="button"
          className="button primary"
          disabled={!selection.size || selection.size !== selected.length}
          onClick={onBackup}
        >
          Tải bản sao ({selection.size})
        </button>
        <p className="source-muted">
          Chỉ sao lưu dữ liệu đã ghi vào trình duyệt. Tệp JSON có thể chứa ghi chú riêng. Hãy cất
          tệp ở nơi bạn tin cậy.
        </p>
        {!!selected.length && (
          <p className="source-muted" role="status">
            Đã chọn {sizeLabel(selectedBytes)} dữ liệu.
            {!!hidden.length && (
              <>
                {' '}
                Bao gồm {hidden.length} mục đang ẩn (
                {hidden.map(item => storeByKey.get(item.key)?.name).join(', ')}).
              </>
            )}
          </p>
        )}
      </div>
      <div>
        <p className="source-muted">
          Đang hiện {visible.length} / {dataStores.length} mục
        </p>
        <ul className="source-list store-list">
          {visible.map(entry => {
            const store = storeByKey.get(entry.key)!
            return (
              <li className="source-record" key={entry.key}>
                <div className="source-actions">
                  <label className="source-check">
                    <input
                      type="checkbox"
                      checked={!!entry.value && selection.get(entry.key) === entry.raw}
                      disabled={!entry.value}
                      onChange={event => {
                        const next = new Map(selection)
                        if (event.target.checked && entry.status === 'valid')
                          next.set(entry.key, entry.raw)
                        else next.delete(entry.key)
                        onSelect(next)
                      }}
                    />
                    <strong>{store.name}</strong>
                  </label>
                  <Link
                    prefetch={false}
                    className="text-link"
                    href={store.href}
                    aria-label={`Mở công cụ ${store.name}`}
                  >
                    Mở công cụ
                  </Link>
                </div>
                <p className={needsAttention(entry) ? 'store-warning' : 'source-muted'}>
                  {statusLabel(entry)}
                </p>
                {(entry.status === 'damaged' || entry.status === 'unsupported') && (
                  <details className="source-details">
                    <summary>Giữ lại dữ liệu chưa đọc được</summary>
                    <p>
                      Hãy tải bản gốc trước khi sửa dữ liệu hoặc xóa bộ nhớ. Tệp văn bản có thể chứa
                      thông tin riêng và chưa thể dùng để khôi phục tự động.
                    </p>
                    <button
                      className="text-button"
                      aria-label={`Tải bản gốc của ${store.name}`}
                      onClick={() => onKeepOriginal(entry.key, entry.raw)}
                    >
                      Tải bản gốc dạng TXT
                    </button>
                  </details>
                )}
              </li>
            )
          })}
        </ul>
        {inventory && !visible.length && <p>Không có mục phù hợp.</p>}
      </div>
    </section>
  )
}
