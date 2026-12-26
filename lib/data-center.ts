import { jsonObject, preservesFields, readStoredValue } from './stored-fields'
import { dataStores, storeByKey } from './data-center-registry'

export const MAX_ARCHIVE_BYTES = 12_000_000
export const ARCHIVE_FORMAT = 'kieu-browser-archive'
type StorageReader = Pick<Storage, 'getItem'>
type StorageWriter = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type BackupValue = { key: string; value: object }
export type Archive = {
  createdAt: string
  entries: BackupValue[]
  unsupported: number
  invalid: string[]
}
export type SnapshotEntry = { key: string; bytes: number } & (
  | { status: 'valid'; raw: string; value: object }
  | { status: 'damaged' | 'unsupported'; raw: string; value: null }
  | { status: 'empty'; raw: null; value: null }
  | { status: 'unavailable'; raw: undefined; value: null }
)
export type Write = { key: string; previous: string | null; next: string | null }

export function byteCount(value: string) {
  return new TextEncoder().encode(value).byteLength
}

function validate(key: string, value: unknown): object | null {
  const definition = storeByKey.get(key)
  if (
    !definition ||
    !jsonObject(value) ||
    definition.required?.some(field => !Object.hasOwn(value, field))
  )
    return null
  try {
    const result = readStoredValue(value, definition.parse, definition.migrate)
    return result?.lossless && jsonObject(result.state) ? result.state : null
  } catch {
    return null
  }
}

export function readInventory(storage: StorageReader): SnapshotEntry[] {
  return dataStores.map(({ key }): SnapshotEntry => {
    let raw
    try {
      raw = storage.getItem(key)
    } catch {
      // A blocked key must never look like a missing key during restore.
      return { key, status: 'unavailable', raw: undefined, value: null, bytes: 0 }
    }
    if (raw === null) return { key, status: 'empty', raw, value: null, bytes: 0 }
    const bytes = byteCount(raw)
    try {
      const value = validate(key, JSON.parse(raw))
      if (value) return { key, status: 'valid', raw, value, bytes }
      return { key, status: 'unsupported', raw, value: null, bytes }
    } catch {
      return { key, status: 'damaged', raw, value: null, bytes }
    }
  })
}

export function makeArchive(entries: BackupValue[], createdAt: string): string {
  return JSON.stringify({ format: ARCHIVE_FORMAT, version: 1, createdAt, entries })
}

export function readArchive(raw: string): Archive | null {
  if (byteCount(raw) > MAX_ARCHIVE_BYTES) return null
  try {
    const file: unknown = JSON.parse(raw)
    if (
      !jsonObject(file) ||
      file.format !== ARCHIVE_FORMAT ||
      file.version !== 1 ||
      typeof file.createdAt !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T/.test(file.createdAt) ||
      !Number.isFinite(Date.parse(file.createdAt)) ||
      !Array.isArray(file.entries) ||
      !file.entries.length ||
      file.entries.length > 128
    )
      return null

    const entries: BackupValue[] = []
    const invalid: string[] = []
    const seen = new Set<string>()
    let unsupported = 0
    for (const record of file.entries) {
      if (
        !jsonObject(record) ||
        typeof record.key !== 'string' ||
        !/^kieu-[a-z0-9-]{1,75}$/.test(record.key) ||
        seen.has(record.key)
      )
        return null
      seen.add(record.key)
      if (!storeByKey.has(record.key)) {
        unsupported++
        continue
      }
      const value = validate(record.key, record.value)
      if (value) entries.push({ key: record.key, value })
      else invalid.push(record.key)
    }
    return { createdAt: file.createdAt, entries, invalid, unsupported }
  } catch {
    return null
  }
}

export function archiveEntries(snapshot: SnapshotEntry[], selected: Set<string>): BackupValue[] {
  return snapshot.flatMap(entry =>
    entry.value && selected.has(entry.key) ? [{ key: entry.key, value: entry.value }] : []
  )
}

export function previewRestore(archive: Archive, local: SnapshotEntry[]) {
  const byKey = new Map(local.map(entry => [entry.key, entry]))
  return archive.entries.flatMap(entry => {
    const stored = byKey.get(entry.key)
    if (!stored) return []
    const status = restoreStatus(stored, entry.value)
    return [{ ...entry, stored, status } as const]
  })
}

function restoreStatus(stored: SnapshotEntry, incoming: object) {
  if (stored.status === 'unavailable') return 'unavailable'
  if (stored.status === 'empty') return 'new'
  if (!stored.value) return 'blocked'
  return preservesFields(stored.value, incoming) && preservesFields(incoming, stored.value)
    ? 'same'
    : 'replace'
}

export type RecoveryResult =
  | { status: 'ok' }
  | { status: 'changed' }
  | { status: 'failed' }
  | { status: 'partial'; keys: string[] }

function writeValue(storage: StorageWriter, key: string, value: string | null) {
  if (value === null) storage.removeItem(key)
  else storage.setItem(key, value)
}

export function applyWrites(storage: StorageWriter, writes: Write[]): RecoveryResult {
  const applied: Write[] = []
  try {
    for (const write of writes) {
      if (!storeByKey.has(write.key) || storage.getItem(write.key) !== write.previous)
        return { status: 'changed' }
    }
    for (const write of writes) {
      // Another tab can write in between the preview and any step of this batch.
      if (storage.getItem(write.key) !== write.previous) throw new Error('stale')
      writeValue(storage, write.key, write.next)
      applied.push(write)
    }
    // An earlier key can change while a later key is being written. Do not
    // advertise a successful restore (or an undo) for a mixed result.
    for (const write of applied) {
      if (storage.getItem(write.key) !== write.next) throw new Error('verification failed')
    }
    return { status: 'ok' }
  } catch {
    const keys: string[] = []
    for (const write of applied.reverse()) {
      try {
        const current = storage.getItem(write.key)
        if (current === write.previous) continue
        if (current === write.next) writeValue(storage, write.key, write.previous)
        if (storage.getItem(write.key) !== write.previous) keys.push(write.key)
      } catch {
        keys.push(write.key)
      }
    }
    return keys.length ? { status: 'partial', keys } : { status: 'failed' }
  }
}
