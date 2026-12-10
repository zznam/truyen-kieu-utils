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
export type SnapshotEntry = {
  key: string
  raw: string | null
  value: object | null
  bytes: number
}
export type Write = { key: string; previous: string | null; next: string | null }

export function byteCount(value: string) {
  return new TextEncoder().encode(value).byteLength
}

function jsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Some older saves lack fields that their validator fills in. Allow those
// defaults while rejecting data a validator silently drops or changes.
function preservesFields(value: unknown, canonical: unknown, depth = 0): boolean {
  if (value === canonical) return true
  if (depth > 32) return false
  if (Array.isArray(value))
    return (
      Array.isArray(canonical) &&
      value.length === canonical.length &&
      value.every((entry, i) => preservesFields(entry, canonical[i], depth + 1))
    )
  if (!jsonObject(value) || !jsonObject(canonical)) return false
  return Object.keys(value).every(
    key => Object.hasOwn(canonical, key) && preservesFields(value[key], canonical[key], depth + 1)
  )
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
    const migrated = definition.migrate ? definition.migrate(value) : value
    const canonical = definition.parse(migrated)
    return jsonObject(canonical) && preservesFields(migrated, canonical) ? canonical : null
  } catch {
    return null
  }
}

export function readInventory(storage: StorageReader): SnapshotEntry[] {
  return dataStores.map(store => {
    const raw = storage.getItem(store.key)
    let value = null
    if (raw !== null) {
      try {
        value = validate(store.key, JSON.parse(raw))
      } catch {
        // Report the unreadable store without hiding the remaining inventory.
      }
    }
    return { key: store.key, raw, value, bytes: raw === null ? 0 : byteCount(raw) }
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
    const status =
      stored.raw === null
        ? 'new'
        : !stored.value
          ? 'blocked'
          : preservesFields(stored.value, entry.value) && preservesFields(entry.value, stored.value)
            ? 'same'
            : 'replace'
    return [{ ...entry, stored, status } as const]
  })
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
    return { status: 'ok' }
  } catch {
    const keys: string[] = []
    for (const write of applied.reverse()) {
      try {
        if (storage.getItem(write.key) !== write.next) keys.push(write.key)
        else writeValue(storage, write.key, write.previous)
      } catch {
        keys.push(write.key)
      }
    }
    return keys.length ? { status: 'partial', keys } : { status: 'failed' }
  }
}
