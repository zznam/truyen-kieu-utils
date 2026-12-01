import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addProject,
  applyAlignment,
  batchAlignment,
  editProject,
  editSegment,
  findSegments,
  initialTranslations,
  languageCode,
  makeProject,
  missingTerms,
  nextUnapproved,
  parseTranslations,
  PROJECT_LIMIT,
  readProject,
  removeProject,
  setTerm,
  shareProject,
} from '../lib/translation'
import { editionRows, editionText, translationMemory } from '../lib/translation-edition'
import { excerpt } from '../lib/reading-room'

test('projects use actual source ranges, constrain target language and validate segment identities', () => {
  const project = makeProject('p1', 'Essai', 'FR-ca', 128, 130)!
  assert.equal(project.language, 'fr-CA')
  assert.deepEqual(
    project.segments.map(row => row.line),
    excerpt(project).map(line => line.id)
  )
  for (const lang of ['vi', 'vi-VN', 'n/a', '']) assert.equal(languageCode(lang), null)
  assert.equal(makeProject('p', 'Long', 'en', 1, 41), null)
  assert.equal(makeProject('p', 'Missing', 'en', 3257, 3258), null)
  const file = JSON.parse(shareProject(project))
  assert.equal(readProject(file, 'copy')?.id, 'copy')
  file.project.segments.reverse()
  assert.equal(readProject(file, 'copy'), null)
  file.project.segments.reverse()
  file.project.cursor = 1
  assert.equal(readProject(file, 'copy'), null)
})

test('a change to the selected wording or rendering invalidates approval while an alternate stays independent', () => {
  let project = initialTranslations().projects[0]
  project = editSegment(project, 1, { approved: true })
  assert.equal(project.segments[0].approved, false)
  project = editSegment(project, 1, { literal: 'A century' })
  project = editSegment(project, 1, { approved: true })
  project = editSegment(project, 1, { poetic: 'A hundred years', note: 'Choices', flagged: true })
  assert.equal(project.segments[0].approved, true)
  assert.equal(nextUnapproved(project), 2)
  assert.equal(findSegments(project, 'flagged', 'tram nam')[0].line, 1)
  assert.equal(findSegments(project, 'approved', 'Century')[0].line, 1)
  project = editSegment(project, 1, { chosen: 'poetic' })
  assert.equal(project.segments[0].approved, false)
  assert.equal(editionRows(project, false)[0].target, 'A hundred years')
  project = editSegment(project, 1, { approved: true })
  project = editSegment(project, 1, { poetic: 'A hundred years more' })
  assert.equal(project.segments[0].approved, false)
})

test('pasted rows align by source position, preserve existing translations, and reject partial input', () => {
  const project = editSegment(initialTranslations().projects[0], 1, { literal: 'Keep' })
  assert.equal(batchAlignment(project, 'literal', 'just one row'), null)
  assert.deepEqual(batchAlignment(project, 'literal', 'one\r\ntwo\r\n'), [{ line: 2, text: 'two' }])
  const next = applyAlignment(project, 'literal', 'one\ntwo')
  assert.deepEqual(
    next.segments.map(row => row.literal),
    ['Keep', 'two']
  )
  assert.equal(applyAlignment(next, 'literal', '1\n2'), next)
  assert.equal(applyAlignment(project, 'poetic', 'x'.repeat(1501) + '\ny'), project)
})

test('glossary occurrences preserve Vietnamese tones and audit full target words in the chosen rendering', () => {
  let project = initialTranslations().projects[0]
  assert.equal(setTerm(project, 'tram nam', 'years'), project)
  project = setTerm(project, 'TRĂM NĂM'.normalize('NFD'), 'century')
  project = setTerm(project, 'trăm năm', 'years')
  assert.equal(project.terms.length, 1)
  project = editSegment(project, 1, { literal: 'YearsAgo', poetic: 'A hundred years.' })
  assert.deepEqual(
    missingTerms(project, project.segments[0], excerpt(project)[0].text).map(term => term.target),
    ['years']
  )
  assert.deepEqual(
    findSegments(project, 'terms', '').map(row => row.line),
    [1]
  )
  project = editSegment(project, 1, { chosen: 'poetic' })
  assert.equal(findSegments(project, 'terms', '').length, 0)
})

test('editions retain attribution, escape XML and exclude private comments and empty/unapproved rows', () => {
  let project = editSegment(initialTranslations().projects[0], 1, {
    literal: 'A & B < C\u0001',
    note: 'private review',
  })
  project = editSegment(project, 2, { literal: 'another' })
  project = editSegment(project, 1, { approved: true })
  project = { ...project, translator: 'Li & K', name: 'Test <draft>' }
  const plain = editionText(project, true, false)
  assert.match(plain, /Nguyễn Du, Truyện Kiều/)
  assert.match(plain, /Bản dịch en · Li & K/)
  assert.doesNotMatch(plain, /Trăm năm|another|private review/)
  assert.match(editionText(project, true, true), /Trăm năm/)
  const tmx = translationMemory(project, true)
  assert.match(tmx, /xml:lang="vi"/)
  assert.match(tmx, /xml:lang="en"/)
  assert.match(tmx, /A &amp; B &lt; C/)
  assert.doesNotMatch(tmx, /private review|another|\u0001/)
})

test('recovery and stale project mutations preserve the other translations', () => {
  let book = initialTranslations()
  const project = book.projects[0]
  assert.equal(parseTranslations({ ...book, activeId: 'missing' }), null)
  assert.equal(parseTranslations({ ...book, projects: [project, project] }), null)
  assert.equal(readProject({ version: 2 }, 'copy'), null)
  const file = JSON.parse(shareProject(project))
  file.project.segments[0].approved = true
  assert.equal(readProject(file, 'copy'), null)
  const imported = readProject(JSON.parse(shareProject(project)), 'copy')!
  book = addProject(book, imported)
  book = removeProject(book, 'first')
  assert.equal(
    editProject(book, 'first', current => ({ ...current, name: 'stale' })),
    book
  )
  for (let i = 1; i < PROJECT_LIMIT; i++) book = addProject(book, { ...project, id: 'p' + i })
  assert.equal(addProject(book, { ...project, id: 'overflow' }), book)
  assert.ok(parseTranslations(book))
  assert.deepEqual(parseTranslations(removeProject(initialTranslations(), 'first')), {
    version: 1,
    projects: [],
    activeId: null,
  })
})
