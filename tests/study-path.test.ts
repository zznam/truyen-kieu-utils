import test from 'node:test'
import assert from 'node:assert/strict'
import {
  defaultPath,
  markStep,
  moveStep,
  newPathBook,
  parsePathBook,
  PATH_HISTORY_LIMIT,
  pathUrl,
  readPathQuery,
  studyPresets,
  type StudyPath,
} from '../lib/study-path'

test('public paths round-trip ordered activities and imported edition ranges, including combined lines', () => {
  const path: StudyPath = { start: 129, end: 129, steps: ['sources', 'lexicon'] }
  assert.deepEqual(readPathQuery(pathUrl(path).split('?')[1]), path)
  assert.deepEqual(readPathQuery('from=129&to=129'), { ...path, steps: defaultPath.steps })
  for (const query of [
    'from=0&to=2',
    'steps=essay',
    'from=1&to=41',
    'from=1.0&to=2',
    'from=2&to=1',
    'from=1&to=4&steps=',
    'from=1&to=4&steps=essay,essay',
    'from=1&to=4&steps=javascript%3Afoo',
  ]) {
    assert.equal(readPathQuery(query), null, query)
  }
  assert.deepEqual(moveStep(path.steps, 0, 1), ['lexicon', 'sources'])
  assert.equal(moveStep(path.steps, 0, -1), path.steps)
})

test('completion is idempotent and specific to both the passage and activity order', () => {
  const path: StudyPath = { start: 2, end: 7, steps: ['essay', 'sources'] }
  const second = { ...path, steps: moveStep(path.steps, 0, 1) }
  const first = markStep(newPathBook(), path, 'essay', true)
  assert.equal(markStep(first, path, 'essay', true), first)
  assert.equal(markStep(first, path, 'translation', true), first)
  const withSecond = markStep(first, second, 'sources', true)
  assert.equal(withSecond.records.length, 2)
  assert.deepEqual(parsePathBook(withSecond), withSecond)
  assert.deepEqual(markStep(withSecond, path, 'essay', false).records, [withSecond.records[0]])
  assert.deepEqual(first.records[0].done, ['essay'])
})

test('new classroom tools and existing saved paths share the same stable source-link format', () => {
  const path: StudyPath = {
    start: 129,
    end: 130,
    steps: ['word-patterns', 'adaptation', 'rubrics'],
  }
  assert.deepEqual(readPathQuery(pathUrl(path).split('?')[1]), path)
  assert.deepEqual(readPathQuery('from=129&to=130&steps=prosody,lexicon'), {
    ...path,
    steps: ['prosody', 'lexicon'],
  })
})

test('history rejects invalid or foreign ticks and retains at most 30 recently marked paths', () => {
  assert.equal(parsePathBook({ version: 2, records: [] }), null)
  assert.equal(
    parsePathBook({ version: 1, records: [{ path: defaultPath, done: ['sources'] }] }),
    null
  )
  let book = newPathBook()
  for (let line = 1; line <= PATH_HISTORY_LIMIT + 1; line++) {
    book = markStep(book, { ...defaultPath, start: line, end: line }, 'prosody', true)
  }
  assert.equal(book.records.length, PATH_HISTORY_LIMIT)
  assert.equal(book.records.at(-1)?.path.start, 2)
  assert.equal(parsePathBook({ ...book, records: [book.records[0], book.records[0]] }), null)
})

test('both performance and motif itineraries retain all three destinations and the chosen source range', () => {
  for (const steps of [studyPresets.performance, studyPresets.motif]) {
    const path: StudyPath = { start: 129, end: 130, steps }
    assert.deepEqual(readPathQuery(pathUrl(path).split('?')[1]), path)
  }
  assert.deepEqual(studyPresets.performance, ['recitation', 'captions', 'cloze'])
  assert.deepEqual(studyPresets.motif, ['motifs', 'marginalia', 'essay'])
})

test('new in-class and creative activities round-trip through a shareable study path', () => {
  const path: StudyPath = {
    start: 129,
    end: 129,
    steps: ['character-web', 'erasure', 'exit-tickets'],
  }
  assert.deepEqual(readPathQuery(pathUrl(path).split('?')[1]), path)
})

test('image evidence, crossword and peer review paths retain the combined line', () => {
  const path: StudyPath = {
    start: 129,
    end: 129,
    steps: ['facsimiles', 'crosswords', 'peer-review'],
  }
  assert.deepEqual(readPathQuery(pathUrl(path).split('?')[1]), path)
})

test('the expert lesson, story chronology and offline edition can share an exact source range', () => {
  const path: StudyPath = { start: 129, end: 130, steps: ['jigsaw', 'narrative-time', 'ebooks'] }
  assert.deepEqual(readPathQuery(pathUrl(path).split('?')[1]), path)
})
