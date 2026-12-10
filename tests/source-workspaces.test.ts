import assert from 'node:assert/strict'
import test from 'node:test'
import {
  citationContext,
  citationLines,
  citationMatches,
  emptyCitations,
  formatCitation,
  inspectCitation,
  saveCitation,
  type Citation,
} from '../lib/citation-ledger'
import {
  compareDialogue,
  dialogueComparisonText,
  dialogueSummary,
  dialogueText,
  dialogueTimeline,
  emptyDialogue,
  saveDialogue,
  type DialogueProject,
  type DialogueTurn,
} from '../lib/dialogue-annotation'
import {
  applyWrites,
  archiveEntries,
  makeArchive,
  previewRestore,
  readArchive,
  readInventory,
} from '../lib/data-center'
import { dataStores } from '../lib/data-center-registry'
import { verses } from '../lib/kieu'
import { LIBRARY_STORAGE_KEY } from '../lib/library'
import { CITATION_KEY } from '../lib/citation-ledger'
import { DIALOGUE_KEY } from '../lib/dialogue-annotation'
import { GAME_STORAGE_KEY } from '../lib/game-progress'
import { READING_ROOM_KEY } from '../lib/reading-room'

const date = '2026-12-10T12:00:00.000Z'
const citation: Citation = {
  id: 'record',
  title: 'Nháp cá nhân',
  section: 'Tiểu luận',
  tags: ['Mở đầu'],
  note: 'Ghi chú riêng',
  checked: true,
  parts: [
    { start: 1, end: 2 },
    { start: 5, end: 6 },
  ],
}
const turn: DialogueTurn = {
  id: 'one',
  range: { start: 2, end: 3 },
  speaker: 'kiều',
  listener: 'vân',
  alternative: 'vân',
  kind: 'Lời thoại',
  confidence: 'Còn tranh luận',
  note: 'Lý do riêng',
}
const project: DialogueProject = {
  id: 'first',
  title: 'Cách đọc thứ nhất',
  range: { start: 1, end: 6 },
  cast: [
    { id: 'kiều', name: 'Kiều' },
    { id: 'vân', name: 'Vân' },
  ],
  turns: [turn],
}

test('citations preserve edition order within each part, omitted spans and attribution', () => {
  const ledger = saveCitation(emptyCitations(), citation)
  assert.equal(ledger.entries.length, 1)
  assert.deepEqual(citationLines(citation.parts), [
    verses[0].text,
    verses[1].text,
    '[…]',
    verses[4].text,
    verses[5].text,
  ])
  assert.deepEqual(
    citationContext(citation.parts[0]).after.map(line => line.id),
    [3, 4]
  )
  assert.equal(citationMatches(citation, 'mo dau'), true)
  assert.equal(citationMatches(citation, '2'), true)
  assert.equal(citationMatches(citation, '4'), false)
  assert.equal(saveCitation(ledger, { ...citation, parts: [{ start: 6, end: 5 }] }), ledger)
  assert.equal(
    saveCitation(ledger, {
      ...citation,
      parts: [
        { start: 1, end: 5 },
        { start: 3, end: 8 },
      ],
    }),
    ledger
  )
  for (const format of ['block', 'inline', 'markdown', 'note'] as const) {
    const text = formatCitation(citation, format)
    assert.match(text, /Nguyễn Du, Truyện Kiều \(dòng 1–2; 5–6, bản văn trong ứng dụng\)/)
    assert.doesNotMatch(text, /Ghi chú riêng|Nháp cá nhân|Mở đầu/)
  }
  assert.match(formatCitation(citation, 'inline'), / \/ /)
  assert.match(formatCitation(citation, 'markdown'), /^> /)
  assert.doesNotMatch(formatCitation(citation, 'note'), /Trăm năm/)
})

test('pasted quote checks keep Vietnamese tones and report an absent row', () => {
  const span = [{ start: 1, end: 2 }]
  const lines = citationLines(span)
  assert.deepEqual(
    inspectCitation(span, lines.join('\r\n')).map(row => row.result),
    ['exact', 'exact']
  )
  assert.deepEqual(
    inspectCitation(span, lines[0].normalize('NFD')).map(row => row.result),
    ['spacing', 'different']
  )
  assert.equal(inspectCitation(span, lines[0].replace('Trăm', 'Trầm'))[0].result, 'different')
})

test('dialogue validates cast, assignment overlap, source boundaries and disputed attributions', () => {
  const start = emptyDialogue()
  const book = saveDialogue(start, project)
  assert.equal(book.projects.length, 1)
  const alternateTurns: DialogueTurn[] = [
    { ...turn, id: 'two', range: { start: 3, end: 5 } },
    { ...turn, id: 'two', range: { start: 6, end: 8 } },
    { ...turn, id: 'two', range: { start: 5, end: 5 }, speaker: 'unknown' },
    { ...turn, id: 'two', range: { start: 5, end: 5 }, confidence: 'Chắc chắn' },
  ]
  for (const other of alternateTurns) {
    assert.equal(saveDialogue(book, { ...project, turns: [turn, other] }), book)
  }
  assert.equal(saveDialogue(book, { ...project, cast: project.cast.slice(0, 1) }), book)
  assert.deepEqual(
    dialogueTimeline(project).map(item => [item.range.start, item.range.end, item.turn?.id]),
    [
      [1, 1, undefined],
      [2, 3, 'one'],
      [4, 6, undefined],
    ]
  )
  assert.equal(dialogueSummary(project).uncovered, 4)
  assert.equal(dialogueSummary(project).uncertain, 1)
  assert.deepEqual(
    dialogueSummary(project).cast.map(member => [member.turns, member.lines, member.addressed]),
    [
      [1, 2, 0],
      [0, 0, 1],
    ]
  )
  assert.match(dialogueText(project, 'vân'), /Kiều → Vân/)
  assert.match(dialogueText(project, 'vân'), /Cách gán khác: Vân/)
  assert.doesNotMatch(dialogueText(project, 'vân'), /Chưa gán lời|Lý do riêng/)
})

test('dialogue comparison identifies distinct speakers and unassigned lines by source ID', () => {
  const alternate: DialogueProject = {
    ...project,
    id: 'second',
    turns: [
      { ...turn, range: { start: 3, end: 4 }, speaker: 'vân', listener: 'kiều', alternative: null },
    ],
  }
  assert.deepEqual(
    compareDialogue(project, alternate)
      .filter(row => row.different)
      .map(row => [row.id, row.a, row.b]),
    [
      [2, 'Kiều', null],
      [3, 'Kiều', 'Vân'],
      [4, null, 'Vân'],
    ]
  )
  assert.match(dialogueComparisonText(project, alternate), /Dòng 3 · Kiều \/ Vân/)
  assert.doesNotMatch(dialogueComparisonText(project, alternate), /Lý do riêng/)
  assert.deepEqual(compareDialogue(project, { ...alternate, range: { start: 3, end: 6 } }), [])
})

function memoryStorage(initial: [string, string][] = []) {
  const records = new Map(initial)
  return {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => {
      records.set(key, value)
    },
    removeItem: (key: string) => {
      records.delete(key)
    },
  }
}

test('the archive validates each owned store, preserves private records and recognizes legacy game progress', () => {
  assert.equal(new Set(dataStores.map(store => store.key)).size, dataStores.length)
  const legacyGame = {
    xp: 345,
    sessions: 7,
    correct: 29,
    best: { missing: 50 },
    dates: ['2026-12-09'],
    perfect: true,
  }
  const storage = memoryStorage([
    [CITATION_KEY, JSON.stringify({ version: 1, entries: [citation] })],
    [DIALOGUE_KEY, JSON.stringify({ version: 1, projects: [project] })],
    [GAME_STORAGE_KEY, JSON.stringify(legacyGame)],
    [READING_ROOM_KEY, '{broken'],
    ['theme', 'dark'],
  ])
  const snapshot = readInventory(storage)
  assert.equal(snapshot.find(item => item.key === READING_ROOM_KEY)?.value, null)
  const entries = archiveEntries(
    snapshot,
    new Set([CITATION_KEY, DIALOGUE_KEY, GAME_STORAGE_KEY, READING_ROOM_KEY, 'theme'])
  )
  assert.equal(entries.length, 3)
  assert.match(makeArchive(entries, date), /Ghi chú riêng/)
  const parsed = readArchive(makeArchive(entries, date))
  assert.equal(parsed?.entries.length, 3)
  assert.match(JSON.stringify(parsed), /"xp":345/)
  assert.doesNotMatch(JSON.stringify(parsed), /"theme"/)
  assert.equal(readArchive(makeArchive([...entries, entries[0]], date)), null)
})

test('restore distinguishes missing, identical, conflicting, corrupt and unsupported data', () => {
  const storedLibrary = { saved: [], progress: 1, fontSize: 22 }
  const storage = memoryStorage([
    [LIBRARY_STORAGE_KEY, JSON.stringify(storedLibrary)],
    [DIALOGUE_KEY, '{bad'],
    [CITATION_KEY, JSON.stringify({ version: 1, entries: [] })],
  ])
  const allowed = readArchive(
    makeArchive(
      [
        { key: LIBRARY_STORAGE_KEY, value: { fontSize: 22, progress: 1, saved: [] } },
        { key: DIALOGUE_KEY, value: { version: 1, projects: [project] } },
        { key: CITATION_KEY, value: { version: 1, entries: [citation] } },
        { key: READING_ROOM_KEY, value: { version: 1, entries: [] } },
        { key: GAME_STORAGE_KEY, value: { xp: -1, sessions: 7, dates: [], correct: 0 } },
        { key: 'kieu-future-v2', value: {} },
      ],
      date
    )
  )
  assert.ok(allowed)
  assert.deepEqual(allowed.invalid, [GAME_STORAGE_KEY])
  assert.equal(allowed.unsupported, 1)
  assert.deepEqual(
    previewRestore(allowed, readInventory(storage)).map(entry => entry.status),
    ['same', 'blocked', 'replace', 'new']
  )
  assert.equal(readArchive('[]'), null)
  assert.equal(readArchive(makeArchive([{ key: '__proto__', value: {} }], date)), null)
})

test('restore and undo fail safely on concurrent changes, partial writes and malformed plans', () => {
  const storage = memoryStorage([
    [CITATION_KEY, 'previous'],
    ['other', 'preserve'],
  ])
  const writes = [
    { key: CITATION_KEY, previous: 'previous', next: 'incoming' },
    { key: DIALOGUE_KEY, previous: null, next: 'dialogue' },
  ]
  assert.deepEqual(
    applyWrites(storage, [...writes, { key: 'other', previous: 'preserve', next: 'bad' }]),
    { status: 'changed' }
  )
  assert.equal(storage.getItem(CITATION_KEY), 'previous')
  const failing = {
    ...storage,
    setItem(key: string, value: string) {
      if (key === DIALOGUE_KEY) throw new Error('quota')
      storage.setItem(key, value)
    },
  }
  assert.deepEqual(applyWrites(failing, writes), { status: 'failed' })
  assert.equal(storage.getItem(CITATION_KEY), 'previous')
  assert.deepEqual(applyWrites(storage, writes), { status: 'ok' })
  assert.deepEqual(applyWrites(storage, writes), { status: 'changed' })
  const undo = writes.map(write => ({ key: write.key, previous: write.next, next: write.previous }))
  assert.deepEqual(applyWrites(storage, undo), { status: 'ok' })
  assert.equal(storage.getItem(CITATION_KEY), 'previous')
  assert.equal(storage.getItem(DIALOGUE_KEY), null)
  assert.equal(storage.getItem('other'), 'preserve')
})

test('whole-browser archives preserve both lines of legacy bookmarks without accepting broken line IDs', () => {
  const legacy = { saved: [2, 1, 4], progress: 4, fontSize: 26 }
  const expected = { saved: [1, 3], progress: 4, fontSize: 26 }
  const key = LIBRARY_STORAGE_KEY
  const local = readInventory(memoryStorage([[key, JSON.stringify(legacy)]]))
  assert.deepEqual(archiveEntries(local, new Set([key])), [{ key, value: expected }])
  const archive = readArchive(makeArchive([{ key, value: legacy }], date))
  assert.deepEqual(archive?.entries, [{ key, value: expected }])
  assert.equal(previewRestore(archive!, local)[0]?.status, 'same')
  for (const invalid of [
    { ...legacy, saved: [2, -1] },
    { ...legacy, saved: ['2'] },
    { ...legacy, progress: 0 },
    { ...legacy, futureField: 'unknown' },
  ])
    assert.deepEqual(readArchive(makeArchive([{ key, value: invalid }], date))?.invalid, [key])
})
