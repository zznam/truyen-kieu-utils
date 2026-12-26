import assert from 'node:assert/strict'
import test from 'node:test'
import { CITATION_KEY, emptyCitations, parseCitations } from '../lib/citation-ledger'
import { DIALOGUE_KEY, emptyDialogue } from '../lib/dialogue-annotation'
import {
  applyWrites,
  archiveEntries,
  makeArchive,
  previewRestore,
  readArchive,
  readInventory,
} from '../lib/data-center'
import { GAME_STORAGE_KEY } from '../lib/game-progress'
import { LIBRARY_STORAGE_KEY, migrateBookmarkIds, parseLibrary } from '../lib/library'
import { readStoredValue } from '../lib/stored-fields'

const date = '2026-12-27T00:00:00.000Z'

test('the shared reader keeps usable fields in memory without authorizing a lossy write', () => {
  const ledger = { ...emptyCitations(), future: 'giữ nguyên' }
  assert.deepEqual(readStoredValue(ledger, parseCitations), {
    state: emptyCitations(),
    lossless: false,
  })
  assert.equal(readStoredValue({ version: 2 }, parseCitations), null)
  const library = { saved: [1, 2, 129, 3257, 3256], progress: 3257 }
  assert.deepEqual(readStoredValue(library, parseLibrary, migrateBookmarkIds), {
    state: { saved: [1, 129, 3256], progress: 3257, fontSize: 22 },
    lossless: true,
  })
  assert.deepEqual(library.saved, [1, 2, 129, 3257, 3256])
  for (const bad of [
    null,
    'old',
    { ...library, saved: [1, -3] },
    { ...library, extra: true },
    { ...library, fontSize: 23 },
  ]) {
    assert.equal(readStoredValue(bad, parseLibrary, migrateBookmarkIds)?.lossless, false)
  }
})

test('one inaccessible key does not hide healthy archives or become a restore target', () => {
  const state = readInventory({
    getItem(key) {
      if (key === CITATION_KEY) throw new Error('No access')
      if (key === DIALOGUE_KEY) return JSON.stringify(emptyDialogue())
      return null
    },
  })
  assert.equal(state.find(item => item.key === CITATION_KEY)?.raw, undefined)
  const entries = archiveEntries(state, new Set([CITATION_KEY, DIALOGUE_KEY]))
  assert.deepEqual(entries, [{ key: DIALOGUE_KEY, value: emptyDialogue() }])
  const archive = readArchive(
    makeArchive([...entries, { key: CITATION_KEY, value: emptyCitations() }], date)
  )
  assert.ok(archive)
  assert.deepEqual(
    previewRestore(archive, state).map(item => item.status),
    ['same', 'unavailable']
  )
})

test('library backups default the legacy font size, but require bookmarks and reading position', () => {
  const key = LIBRARY_STORAGE_KEY
  const legacy = { saved: [1], progress: 42 }
  const expected = [{ key, value: { ...legacy, fontSize: 22 } }]
  const inventory = readInventory({
    getItem: requested => (requested === key ? JSON.stringify(legacy) : null),
  })
  assert.deepEqual(archiveEntries(inventory, new Set([key])), expected)
  const archive = readArchive(makeArchive([{ key, value: legacy }], date))
  assert.ok(archive)
  assert.deepEqual(archive.entries, expected)
  assert.equal(previewRestore(archive, inventory)[0].status, 'same')
  for (const value of [{}, { saved: [1] }, { progress: 42 }, { ...legacy, fontSize: 23 }]) {
    assert.deepEqual(readArchive(makeArchive([{ key, value }], date))?.invalid, [key])
  }
})

test('a single failed read invalidates undo before, during or after the writes and rolls back the batch', () => {
  const undo = [
    { key: CITATION_KEY, previous: 'restored', next: null },
    { key: DIALOGUE_KEY, previous: 'restored', next: 'original' },
  ]
  for (const failOn of [1, 4, 5]) {
    const saved = new Map(undo.map(item => [item.key, item.previous]))
    let reads = 0
    const storage = {
      getItem(key: string) {
        if (++reads === failOn) throw new Error('Read unavailable')
        return saved.get(key) ?? null
      },
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    }
    assert.deepEqual(applyWrites(storage, undo), { status: 'unavailable' })
    for (const item of undo) assert.equal(storage.getItem(item.key), item.previous)
  }
})

test('the archive accepts the same lossless legacy game counters as the play page', () => {
  const partial = { xp: 60, sessions: 3 }
  const legacy = readArchive(makeArchive([{ key: GAME_STORAGE_KEY, value: partial }], date))
  assert.ok(legacy?.entries.length)
  assert.match(JSON.stringify(legacy.entries), /"xp":60/)
  const bad = readArchive(
    makeArchive([{ key: GAME_STORAGE_KEY, value: { ...partial, correct: 50 } }], date)
  )
  assert.deepEqual(bad?.invalid, [GAME_STORAGE_KEY])
})

test('a concurrent edit to an earlier write prevents success and is not rolled back', () => {
  const saved = new Map<string, string>()
  const writes = [
    { key: CITATION_KEY, previous: null, next: 'new' },
    { key: DIALOGUE_KEY, previous: null, next: 'new' },
  ]
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem(key: string, raw: string) {
      saved.set(key, raw)
      if (key === DIALOGUE_KEY) saved.set(CITATION_KEY, 'other tab')
    },
    removeItem: (key: string) => saved.delete(key),
  }
  assert.deepEqual(applyWrites(storage, writes), { status: 'partial', keys: [CITATION_KEY] })
  assert.equal(saved.get(CITATION_KEY), 'other tab')
  assert.equal(saved.has(DIALOGUE_KEY), false)
})
