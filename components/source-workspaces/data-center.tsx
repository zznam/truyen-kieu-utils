'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { downloadText } from '@/components/download-text'
import { BackupPanel, sizeLabel } from './backup-panel'
import {
  applyWrites,
  archiveEntries,
  byteCount,
  canKeepOriginal,
  makeArchive,
  MAX_ARCHIVE_BYTES,
  previewRestore,
  readArchive,
  readInventory,
  type Archive,
  type SnapshotEntry,
  type Write,
} from '@/lib/data-center'
import { storeByKey } from '@/lib/data-center-registry'

const restoreLabel = {
  new: 'Chưa có trên trình duyệt',
  replace: 'Khác dữ liệu hiện có',
  same: 'Đã có cùng nội dung',
  blocked: 'Dữ liệu hiện có không đọc được',
  unavailable: 'Không thể kiểm tra dữ liệu hiện có',
}
const dates = new Intl.DateTimeFormat('vi', { dateStyle: 'medium', timeStyle: 'short' })

// Access to localStorage itself can throw. Keep each lookup within the
// inventory reader's per-key boundary so imported files can still be previewed.
function readBrowserInventory() {
  return readInventory({ getItem: key => window.localStorage.getItem(key) })
}

export function DataCenter() {
  const [inventory, setInventory] = useState<SnapshotEntry[] | null>(null)
  const blocked = inventory?.every(item => item.status === 'unavailable')
  const [exportKeys, setExportKeys] = useState(() => new Map<string, string>())
  const [archive, setArchive] = useState<Archive | null>(null)
  const [filename, setFilename] = useState('')
  const [importKeys, setImportKeys] = useState(() => new Map<string, string | null>())
  const [reading, setReading] = useState(false)
  const [undo, setUndo] = useState<Write[] | null>([])
  const [message, setMessage] = useState('')
  const request = useRef(0)

  const refresh = useCallback(() => {
    setInventory(readBrowserInventory())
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
    if (undo?.some(write => current.get(write.key) !== write.previous)) setUndo(null)
    const changed = new Set<string>()
    for (const [key, raw] of exportKeys) if (current.get(key) !== raw) changed.add(key)
    for (const [key, raw] of importKeys) if (current.get(key) !== raw) changed.add(key)
    if (!changed.size) return
    const names = [...changed].map(key => storeByKey.get(key)?.name).join(', ')
    if ([...exportKeys.keys()].some(key => changed.has(key))) setExportKeys(new Map())
    if ([...importKeys.keys()].some(key => changed.has(key))) setImportKeys(new Map())
    setMessage(`Dữ liệu đã đổi (${names}). Hãy chọn lại các mục trong nhóm bị ảnh hưởng.`)
  }, [inventory, exportKeys, importKeys, undo])

  const preview = archive && inventory ? previewRestore(archive, inventory) : []
  const chosen = preview.flatMap(item => {
    const previous = item.stored.raw
    if (previous === undefined || importKeys.get(item.key) !== previous) return []
    if (!item.selectable) return []
    return [{ key: item.key, previous, next: JSON.stringify(item.value) }]
  })
  const restoreChanged = chosen.length !== importKeys.size
  const replacements = new Map(
    chosen.flatMap(item => (item.previous === null ? [] : [[item.key, item.previous] as const]))
  )

  function keepOriginal(key: string, expected: string) {
    const current = readBrowserInventory()
    setInventory(current)
    const item = current.find(entry => entry.key === key)
    if (!canKeepOriginal(item) || item.raw !== expected) {
      setMessage('Chưa tải bản gốc. Dữ liệu đã đổi hoặc không còn đọc được. Hãy kiểm tra lại.')
      return
    }
    downloadText(item.raw, `ban-goc-${key}.txt`, 'text/plain;charset=utf-8')
    setMessage('Đã tạo bản gốc dạng TXT để kiểm tra thủ công.')
  }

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
      const current = readBrowserInventory()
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
        const latest = readBrowserInventory()
        setInventory(latest)
        setArchive(parsed)
        setImportKeys(
          new Map(
            previewRestore(parsed, latest)
              .filter(item => item.status === 'new')
              .map(item => [item.key, null])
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
      } else {
        // A new preview must explicitly reauthorize each overwrite after a conflict.
        setImportKeys(new Map())
        // Even a one-off failed check breaks continuity. The next inventory read
        // may succeed with identical bytes, but must not reauthorize this undo.
        if (
          result.status !== 'failed' &&
          undo?.some(item => writes.some(write => write.key === item.key))
        ) {
          setUndo(null)
        }
        if (result.status === 'changed')
          setMessage('Dữ liệu đã đổi. Xem lại bản xem trước rồi chọn lại mục cần khôi phục.')
        if (result.status === 'unavailable')
          setMessage(
            'Không thể kiểm tra dữ liệu trong trình duyệt. Hãy kiểm tra lại trước khi khôi phục.'
          )
        if (result.status === 'failed')
          setMessage('Không ghi được dữ liệu. Các lượt ghi của lần này đã được hoàn tác.')
        if (result.status === 'partial')
          setMessage(
            `Không hoàn tác được một số mục. Hãy kiểm tra: ${result.keys.map(key => storeByKey.get(key)?.name).join(', ')}.`
          )
      }
      // Same-tab providers do not receive native storage events. Also refresh
      // the affected stores when a rollback could not restore every value.
      const affected =
        result.status === 'ok'
          ? writes.map(write => write.key)
          : result.status === 'partial'
            ? result.keys
            : []
      const latest = readBrowserInventory()
      setInventory(latest)
      for (const entry of latest) {
        if (!affected.includes(entry.key) || entry.raw === undefined) continue
        window.dispatchEvent(
          new StorageEvent('storage', {
            storageArea: storage,
            key: entry.key,
            newValue: entry.raw,
          })
        )
      }
    } catch {
      if (undo?.length) setUndo(null)
      setImportKeys(new Map())
      setMessage('Không thể truy cập bộ nhớ trình duyệt.')
      refresh()
    }
  }

  return (
    <div className="source-stack">
      {blocked && (
        <p role="alert">
          Trình duyệt đang chặn quyền truy cập kho dữ liệu. Bạn vẫn có thể xem tệp sao lưu. Hãy cho
          phép lưu dữ liệu trang web rồi chọn “Kiểm tra lại”.
        </p>
      )}
      <p role="status">{message}</p>
      <a className="text-link store-jump" href="#restore-heading">
        Đến phần khôi phục từ tệp
      </a>
      <div className="source-grid source-columns">
        <BackupPanel
          inventory={inventory}
          selection={exportKeys}
          onSelect={setExportKeys}
          onRefresh={refresh}
          onBackup={() => downloadSelected(exportKeys, 'backup')}
          onKeepOriginal={keepOriginal}
        />
        <section className="source-panel source-stack" aria-labelledby="restore-heading">
          <h2 id="restore-heading" tabIndex={-1}>
            Khôi phục từ tệp
          </h2>
          <p>
            Chọn tệp JSON tối đa 12 MB để xem trước. Chỉ những mục bạn chọn mới được ghi vào trình
            duyệt.
          </p>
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
              {!!preview.length && (
                <p className="source-muted">
                  {preview.filter(item => item.status === 'new').length} mục mới ·{' '}
                  {preview.filter(item => item.status === 'replace').length} mục khác bản hiện có ·{' '}
                  {preview.filter(item => item.status === 'same').length} mục giống nhau ·{' '}
                  {
                    preview.filter(
                      item => item.status === 'blocked' || item.status === 'unavailable'
                    ).length
                  }{' '}
                  mục bị chặn
                </p>
              )}
              <ul className="source-list">
                {preview.map(item => (
                  <li key={item.key} className="source-record">
                    <label className="source-check">
                      <input
                        type="checkbox"
                        disabled={!item.selectable}
                        checked={chosen.some(entry => entry.key === item.key)}
                        onChange={event => {
                          const checked = event.currentTarget.checked
                          setImportKeys(keys => {
                            const next = new Map(keys)
                            if (checked && item.stored.raw !== undefined)
                              next.set(item.key, item.stored.raw)
                            else next.delete(item.key)
                            return next
                          })
                        }}
                      />
                      <strong>{storeByKey.get(item.key)?.name}</strong>
                    </label>
                    <p className="source-muted">
                      {restoreLabel[item.status]} · Tệp{' '}
                      {sizeLabel(byteCount(JSON.stringify(item.value)))}
                      {item.status === 'replace' && (
                        <> · Trình duyệt {sizeLabel(item.stored.bytes)}</>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
              {!!replacements.size && (
                <>
                  <p>
                    {replacements.size} mục đã chọn sẽ thay toàn bộ dữ liệu hiện có của từng công
                    cụ.
                  </p>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={restoreChanged}
                    onClick={() => downloadSelected(replacements, 'recovery')}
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
                    replacements.size &&
                    !window.confirm(`Thay dữ liệu của ${replacements.size} công cụ đã chọn?`)
                  )
                    return
                  apply(chosen)
                }}
              >
                Khôi phục {chosen.length} mục đã chọn
              </button>
            </div>
          )}
          {undo === null && (
            <p role="status">
              Không thể hoàn tác vì dữ liệu đã thay đổi hoặc không thể kiểm tra lại.
            </p>
          )}
          {undo && !!undo.length && (
            <button type="button" className="button secondary" onClick={() => apply(undo, true)}>
              Hoàn tác lượt khôi phục
            </button>
          )}
          <a className="text-link store-jump" href="#backup-heading">
            Về phần sao lưu
          </a>
        </section>
      </div>
    </div>
  )
}
