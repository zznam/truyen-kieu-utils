'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { downloadText } from '@/components/download-text'
import { normalize } from '@/lib/kieu'
import {
  applyWrites,
  archiveEntries,
  byteCount,
  makeArchive,
  MAX_ARCHIVE_BYTES,
  previewRestore,
  readArchive,
  readInventory,
  type Archive,
  type SnapshotEntry,
  type Write,
} from '@/lib/data-center'
import { dataGroups, dataStores, storeByKey } from '@/lib/data-center-registry'

const restoreLabel = {
  new: 'Chưa có trên trình duyệt',
  replace: 'Khác dữ liệu hiện có',
  same: 'Đã có cùng nội dung',
  blocked: 'Dữ liệu hiện có không đọc được',
}
const amounts = new Intl.NumberFormat('vi', { maximumFractionDigits: 1 })
const dates = new Intl.DateTimeFormat('vi', { dateStyle: 'medium', timeStyle: 'short' })
function sizeLabel(bytes: number) {
  return bytes >= 1024 ? `${amounts.format(bytes / 1024)} KB` : `${bytes} B`
}

export function DataCenter() {
  const [inventory, setInventory] = useState<SnapshotEntry[] | null>(null)
  const [blocked, setBlocked] = useState(false)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [savedOnly, setSavedOnly] = useState(false)
  const [exportKeys, setExportKeys] = useState(() => new Map<string, string>())
  const [archive, setArchive] = useState<Archive | null>(null)
  const [filename, setFilename] = useState('')
  const [importKeys, setImportKeys] = useState(() => new Map<string, string | null>())
  const [reading, setReading] = useState(false)
  const [undo, setUndo] = useState<Write[]>([])
  const [message, setMessage] = useState('')
  const request = useRef(0)

  const refresh = useCallback(() => {
    try {
      setInventory(readInventory(localStorage))
      setBlocked(false)
    } catch {
      setInventory(null)
      setBlocked(true)
    }
  }, [])

  useEffect(() => {
    refresh()
    function storageChanged(event: StorageEvent) {
      if (event.isTrusted && (event.key === null || storeByKey.has(event.key))) refresh()
    }
    window.addEventListener('storage', storageChanged)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('storage', storageChanged)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  // Once a change has been observed, returning to the old bytes must not
  // silently reselect a private store or authorize a replacement again.
  useEffect(() => {
    const current = new Map(inventory?.map(entry => [entry.key, entry.raw]))
    const changed = new Set<string>()
    for (const [key, raw] of exportKeys) if (current.get(key) !== raw) changed.add(key)
    for (const [key, raw] of importKeys) if (current.get(key) !== raw) changed.add(key)
    if (!changed.size) return
    const names = [...changed].map(key => storeByKey.get(key)?.name).join(', ')
    if ([...exportKeys.keys()].some(key => changed.has(key))) setExportKeys(new Map())
    if ([...importKeys.keys()].some(key => changed.has(key))) setImportKeys(new Map())
    setMessage(`Dữ liệu đã đổi (${names}). Hãy chọn lại các mục trong nhóm bị ảnh hưởng.`)
  }, [inventory, exportKeys, importKeys])

  const inventoryByKey = new Map(inventory?.map(entry => [entry.key, entry]))
  const stored = inventory?.filter(entry => entry.raw !== null) ?? []
  const visible = dataStores.filter(store => {
    const local = inventoryByKey.get(store.key)
    return (
      (!savedOnly || (local && local.raw !== null)) &&
      (!group || store.group === group) &&
      normalize(store.name).includes(normalize(query.trim()))
    )
  })
  const preview = archive && inventory ? previewRestore(archive, inventory) : []
  const chosen = preview.filter(
    item =>
      importKeys.get(item.key) === item.stored.raw &&
      (item.status === 'new' || item.status === 'replace')
  )
  const restoreChanged = chosen.length !== importKeys.size
  const replacements = chosen.filter(item => item.status === 'replace')

  function exportBackup(entries: ReturnType<typeof archiveEntries>, prefix: string) {
    const date = new Date().toISOString()
    const text = makeArchive(entries, date)
    if (byteCount(text) > MAX_ARCHIVE_BYTES) {
      setMessage('Bản sao vượt 12 MB. Hãy chia dữ liệu thành các tệp nhỏ hơn.')
      return
    }
    downloadText(text, `${prefix}-${date.slice(0, 10)}.json`, 'application/json;charset=utf-8')
    setMessage(`Đã tạo tệp với ${entries.length} mục dữ liệu.`)
  }

  function downloadSelected(expected: Map<string, string>, kind: 'backup' | 'recovery') {
    try {
      const current = readInventory(localStorage)
      const byKey = new Map(current.map(item => [item.key, item]))
      const changed = [...expected.keys()].filter(key => {
        const item = byKey.get(key)
        return !item?.value || item.raw !== expected.get(key)
      })
      if (changed.length) {
        const names = changed.map(key => storeByKey.get(key)?.name).join(', ')
        setMessage(
          `Chưa tạo bản sao. Dữ liệu đã đổi hoặc không đọc được (${names}). Hãy xem lại các mục đã chọn.`
        )
        if (kind === 'backup') {
          const remaining = new Map(expected)
          for (const key of changed) remaining.delete(key)
          setExportKeys(remaining)
        } else setImportKeys(new Map())
      } else if (expected.size) {
        exportBackup(
          archiveEntries(current, new Set(expected.keys())),
          kind === 'backup' ? 'sao-luu-kieu' : 'truoc-khi-khoi-phuc-kieu'
        )
      }
      setInventory(current)
    } catch {
      setMessage('Không đọc được bộ nhớ trình duyệt.')
    }
  }

  async function openFile(file: File) {
    const id = ++request.current
    setReading(true)
    setArchive(null)
    setImportKeys(new Map())
    setFilename(file.name)
    setMessage('')
    if (file.size > MAX_ARCHIVE_BYTES) {
      setMessage('Tệp vượt giới hạn 12 MB.')
      setReading(false)
      return
    }
    try {
      const parsed = readArchive(await file.text())
      if (id !== request.current) return
      if (!parsed) setMessage('Tệp sai định dạng hoặc phiên bản sao lưu.')
      else {
        let latest: SnapshotEntry[] = []
        try {
          latest = readInventory(localStorage)
        } catch {
          /* Preview stays read-only. */
        }
        setInventory(latest.length ? latest : null)
        setBlocked(!latest.length)
        setArchive(parsed)
        setImportKeys(
          new Map(
            previewRestore(parsed, latest)
              .filter(item => item.status === 'new')
              .map(item => [item.key, item.stored.raw])
          )
        )
      }
    } catch {
      if (id === request.current) setMessage('Không thể đọc tệp.')
    } finally {
      if (id === request.current) setReading(false)
    }
  }

  function clearFile() {
    request.current++
    setFilename('')
    setArchive(null)
    setImportKeys(new Map())
    setReading(false)
    setMessage('')
  }

  function apply(writes: Write[], reverting = false) {
    try {
      const storage = window.localStorage
      const result = applyWrites(storage, writes)
      if (result.status === 'ok') {
        if (writes.some(write => exportKeys.has(write.key))) setExportKeys(new Map())
        setUndo(
          reverting
            ? []
            : writes.map(write => ({ key: write.key, previous: write.next, next: write.previous }))
        )
        setImportKeys(new Map())
        setMessage(
          reverting ? 'Đã hoàn tác lượt khôi phục.' : `Đã khôi phục ${writes.length} mục dữ liệu.`
        )
        for (const write of writes)
          window.dispatchEvent(
            new StorageEvent('storage', {
              storageArea: storage,
              key: write.key,
              oldValue: write.previous,
              newValue: write.next,
            })
          )
      } else {
        // A new preview must explicitly reauthorize each overwrite after a conflict.
        setImportKeys(new Map())
        if (result.status === 'changed')
          setMessage('Dữ liệu đã đổi. Xem lại bản xem trước rồi chọn lại mục cần khôi phục.')
        if (result.status === 'failed')
          setMessage('Không ghi được dữ liệu. Các lượt ghi của lần này đã được hoàn tác.')
        if (result.status === 'partial')
          setMessage(
            `Không hoàn tác được một số mục. Hãy kiểm tra: ${result.keys.map(key => storeByKey.get(key)?.name).join(', ')}.`
          )
      }
    } catch {
      setMessage('Không thể truy cập bộ nhớ trình duyệt.')
    }
    refresh()
  }

  return (
    <div className="source-stack">
      {blocked && <p role="alert">Trình duyệt đang chặn quyền truy cập kho dữ liệu.</p>}
      <p role="status">{message}</p>
      <div className="source-grid source-columns">
        <section className="source-panel source-stack" aria-labelledby="backup-heading">
          <h2 id="backup-heading">Sao lưu từ trình duyệt</h2>
          {!inventory && !blocked && <p>Đang kiểm tra kho dữ liệu…</p>}
          {inventory && (
            <p>
              {stored.length} mục có dữ liệu ·{' '}
              {sizeLabel(stored.reduce((sum, entry) => sum + entry.bytes, 0))}
            </p>
          )}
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
          <label className="source-check">
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={event => setSavedOnly(event.target.checked)}
            />{' '}
            Chỉ hiện mục có dữ liệu
          </label>
          <div className="source-actions">
            <button
              type="button"
              className="text-button"
              onClick={() =>
                setExportKeys(keys => {
                  const next = new Map(keys)
                  for (const store of visible) {
                    const entry = inventoryByKey.get(store.key)
                    if (entry?.value && entry.raw !== null) next.set(store.key, entry.raw)
                  }
                  return next
                })
              }
            >
              Chọn mục hợp lệ đang hiện
            </button>
            <button
              type="button"
              className="text-button"
              disabled={!exportKeys.size}
              onClick={() => setExportKeys(new Map())}
            >
              Bỏ chọn sao lưu
            </button>
            <button type="button" className="text-button" onClick={refresh}>
              Kiểm tra lại
            </button>
          </div>
          <button
            type="button"
            className="button primary"
            disabled={!exportKeys.size}
            onClick={() => downloadSelected(exportKeys, 'backup')}
          >
            Tải bản sao ({exportKeys.size})
          </button>
          <ul className="source-list">
            {visible.map(store => {
              const entry = inventoryByKey.get(store.key)
              return (
                <li className="source-record" key={store.key}>
                  <label className="source-check">
                    <input
                      type="checkbox"
                      checked={!!entry?.value && exportKeys.get(store.key) === entry.raw}
                      disabled={!entry?.value}
                      onChange={event => {
                        const checked = event.currentTarget.checked
                        setExportKeys(keys => {
                          const next = new Map(keys)
                          if (checked && entry?.raw) next.set(store.key, entry.raw)
                          else next.delete(store.key)
                          return next
                        })
                      }}
                    />
                    <strong>{store.name}</strong>
                  </label>
                  <div className="source-actions">
                    <span className="source-muted">
                      {entry?.value
                        ? sizeLabel(entry.bytes)
                        : entry?.raw != null
                          ? 'Không đọc được'
                          : entry
                            ? 'Chưa có dữ liệu'
                            : 'Chưa kiểm tra'}
                    </span>
                    <Link className="text-link" href={store.href}>
                      Mở công cụ
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
          {!visible.length && <p>Không có mục phù hợp.</p>}
        </section>
        <section className="source-panel source-stack" aria-labelledby="restore-heading">
          <h2 id="restore-heading">Khôi phục từ tệp</h2>
          <p>Bản sao có thể chứa ghi chú riêng. Hãy cất tệp ở nơi bạn tin cậy.</p>
          <label>
            Chọn bản sao Kiều
            <input
              type="file"
              accept=".json,application/json"
              onChange={event => {
                const file = event.target.files?.[0]
                if (file) void openFile(file)
                event.target.value = ''
              }}
            />
          </label>
          {filename && (
            <div className="source-actions">
              <strong>{filename}</strong>
              <button type="button" className="text-button" onClick={clearFile}>
                Đóng bản xem trước
              </button>
            </div>
          )}
          {reading && <p>Đang đọc tệp…</p>}
          {archive && (
            <div className="source-stack">
              <p>
                Tạo lúc{' '}
                <time dateTime={archive.createdAt}>
                  {dates.format(new Date(archive.createdAt))}
                </time>{' '}
                · {archive.entries.length} mục hợp lệ
              </p>
              {archive.unsupported > 0 && (
                <p>{archive.unsupported} mục thuộc công cụ chưa được hỗ trợ.</p>
              )}
              {!!archive.invalid.length && (
                <p role="alert">
                  Mục sai dữ liệu:{' '}
                  {archive.invalid.map(key => storeByKey.get(key)?.name).join(', ')}.
                </p>
              )}
              <ul className="source-list">
                {preview.map(item => (
                  <li key={item.key} className="source-record">
                    <label className="source-check">
                      <input
                        type="checkbox"
                        disabled={item.status === 'same' || item.status === 'blocked'}
                        checked={chosen.some(entry => entry.key === item.key)}
                        onChange={event => {
                          const checked = event.currentTarget.checked
                          setImportKeys(keys => {
                            const next = new Map(keys)
                            if (checked) next.set(item.key, item.stored.raw)
                            else next.delete(item.key)
                            return next
                          })
                        }}
                      />
                      <strong>{storeByKey.get(item.key)?.name}</strong>
                    </label>
                    <p className="source-muted">
                      {restoreLabel[item.status]} ·{' '}
                      {sizeLabel(byteCount(JSON.stringify(item.value)))}
                    </p>
                  </li>
                ))}
              </ul>
              {!!replacements.length && (
                <>
                  <p>
                    {replacements.length} mục đã chọn sẽ thay toàn bộ dữ liệu hiện có của từng công
                    cụ.
                  </p>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={restoreChanged}
                    onClick={() =>
                      downloadSelected(
                        new Map(replacements.map(item => [item.key, item.stored.raw!])),
                        'recovery'
                      )
                    }
                  >
                    Tải bản trước khi thay
                  </button>
                </>
              )}
              <button
                type="button"
                className="button primary"
                disabled={!chosen.length || restoreChanged}
                onClick={() => {
                  if (
                    replacements.length &&
                    !window.confirm(`Thay dữ liệu của ${replacements.length} công cụ đã chọn?`)
                  )
                    return
                  apply(
                    chosen.map(item => ({
                      key: item.key,
                      previous: item.stored.raw,
                      next: JSON.stringify(item.value),
                    }))
                  )
                }}
              >
                Khôi phục {chosen.length} mục đã chọn
              </button>
            </div>
          )}
          {!!undo.length && (
            <button type="button" className="button secondary" onClick={() => apply(undo, true)}>
              Hoàn tác lượt khôi phục
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
