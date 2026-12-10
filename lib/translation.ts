import { z } from 'zod'
import { normalize, words } from './kieu'
import { excerpt, MAX_EXCERPT_LINES } from './reading-room'

export const TRANSLATION_KEY = 'kieu-parallel-translation-v1'
export const PROJECT_LIMIT = 12
export const TERM_LIMIT = 60
export const TARGET_LIMIT = 1500
export const TERM_LENGTH = 80
export const TRANSLATION_FILE_LIMIT = 2_000_000
const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const nonblank = (max: number) => z.string().trim().min(1).max(max)
const style = z.enum(['literal', 'poetic'])
export type Style = z.infer<typeof style>
export const styleNames = { literal: 'Sát nghĩa', poetic: 'Chuyển thơ' } as const
const segmentSchema = z
  .object({
    line: z.number().int(),
    literal: z.string().max(TARGET_LIMIT),
    poetic: z.string().max(TARGET_LIMIT),
    note: z.string().max(800),
    chosen: style,
    flagged: z.boolean(),
    approved: z.boolean(),
  })
  .refine(segment => !segment.approved || !!segment[segment.chosen].trim())
const termSchema = z.object({ source: nonblank(TERM_LENGTH), target: nonblank(TERM_LENGTH) })

export function languageCode(input: string): string | null {
  try {
    const code = Intl.getCanonicalLocales(input.trim())[0]
    return code && code.split('-')[0] !== 'vi' && code.length <= 40 ? code : null
  } catch {
    return null
  }
}

const projectSchema = z
  .object({
    id: identifier,
    name: nonblank(100),
    language: z.string().min(1).max(40),
    translator: z.string().max(100),
    start: z.number().int(),
    end: z.number().int(),
    cursor: z.number().int(),
    segments: z.array(segmentSchema).min(1).max(MAX_EXCERPT_LINES),
    terms: z.array(termSchema).max(TERM_LIMIT),
  })
  .refine(project => {
    const lines = excerpt(project)
    if (
      languageCode(project.language) !== project.language ||
      lines.length !== project.segments.length
    )
      return false
    if (
      !lines.some(line => line.id === project.cursor) ||
      !lines.every((line, i) => line.id === project.segments[i].line)
    )
      return false
    const keys = project.terms.map(term => sourceTokens(term.source).join(' '))
    return (
      new Set(keys).size === keys.length &&
      project.terms.every(term => lines.some(line => hasSourceTerm(line.text, term.source)))
    )
  })

export type Segment = z.infer<typeof segmentSchema>
export type Term = z.infer<typeof termSchema>
export type TranslationProject = z.infer<typeof projectSchema>
export type TranslationBook = {
  version: 1
  activeId: string | null
  projects: TranslationProject[]
}
export type EditProject = (change: (current: TranslationProject) => TranslationProject) => boolean

export function makeProject(
  id: string,
  name: string,
  language: string,
  start: number,
  end: number
): TranslationProject | null {
  const code = languageCode(language)
  const lines = excerpt({ start, end })
  if (
    !identifier.safeParse(id).success ||
    !code ||
    !name.trim() ||
    name.trim().length > 100 ||
    !lines.length
  )
    return null
  return {
    id,
    name: name.trim(),
    language: code,
    translator: '',
    start,
    end,
    cursor: start,
    terms: [],
    segments: lines.map(({ id: line }) => ({
      line,
      literal: '',
      poetic: '',
      note: '',
      chosen: 'literal',
      flagged: false,
      approved: false,
    })),
  }
}

export function initialTranslations(): TranslationBook {
  const first = makeProject('first', 'Mở đầu', 'en', 1, 2)!
  return { version: 1, activeId: first.id, projects: [first] }
}

const bookSchema = z
  .object({
    version: z.literal(1),
    activeId: identifier.nullable(),
    projects: z.array(projectSchema).max(PROJECT_LIMIT),
  })
  .refine(book => {
    const ids = new Set(book.projects.map(project => project.id))
    return (
      ids.size === book.projects.length &&
      (book.activeId === null ? !book.projects.length : ids.has(book.activeId))
    )
  })

export function parseTranslations(value: unknown): TranslationBook | null {
  const parsed = bookSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export function shareProject(project: TranslationProject) {
  return JSON.stringify({ version: 1, format: 'kieu-translation-project', project })
}

export function readProject(value: unknown, newId: string): TranslationProject | null {
  const result = z
    .object({
      version: z.literal(1),
      format: z.literal('kieu-translation-project'),
      project: projectSchema,
    })
    .safeParse(value)
  return result.success && identifier.safeParse(newId).success
    ? { ...result.data.project, id: newId }
    : null
}

export function addProject(book: TranslationBook, project: TranslationProject): TranslationBook {
  if (book.projects.length >= PROJECT_LIMIT || book.projects.some(item => item.id === project.id))
    return book
  return { ...book, activeId: project.id, projects: [...book.projects, project] }
}

export function editProject(
  book: TranslationBook,
  id: string,
  change: (current: TranslationProject) => TranslationProject
): TranslationBook {
  const current = book.projects.find(item => item.id === id)
  if (!current) return book
  const next = change(current)
  return next === current
    ? book
    : { ...book, projects: book.projects.map(item => (item.id === id ? next : item)) }
}

export function removeProject(book: TranslationBook, id: string): TranslationBook {
  const projects = book.projects.filter(item => item.id !== id)
  if (projects.length === book.projects.length) return book
  return {
    ...book,
    projects,
    activeId: book.activeId === id ? (projects[0]?.id ?? null) : book.activeId,
  }
}

export function editSegment(
  project: TranslationProject,
  line: number,
  change: Partial<Omit<Segment, 'line'>>
): TranslationProject {
  const existing = project.segments.find(segment => segment.line === line)
  if (!existing) return project
  const next = { ...existing, ...change }
  if (
    next.chosen !== existing.chosen ||
    next[next.chosen] !== existing[existing.chosen] ||
    !next[next.chosen].trim()
  )
    next.approved = false
  return { ...project, segments: project.segments.map(item => (item.line === line ? next : item)) }
}

// Approve only the selected rendering the reviewer actually read. An edit to the
// alternate rendering or a private note does not invalidate that review.
export function reviewRendering(project: TranslationProject, shown: Segment, approved: boolean) {
  const latest = project.segments.find(segment => segment.line === shown.line)
  if (!latest || latest.chosen !== shown.chosen || latest[latest.chosen] !== shown[shown.chosen])
    return project
  return editSegment(project, shown.line, { approved })
}

function sourceTokens(text: string) {
  return words(text.normalize('NFC').toLocaleLowerCase('vi'))
}
export function hasSourceTerm(text: string, term: string) {
  const source = sourceTokens(text)
  const needle = sourceTokens(term)
  return !!needle.length && source.some((_, i) => needle.every((word, j) => source[i + j] === word))
}

export function setTerm(
  project: TranslationProject,
  source: string,
  target: string
): TranslationProject {
  const key = sourceTokens(source).join(' ')
  const term = { source: source.trim(), target: target.trim() }
  if (
    !termSchema.safeParse(term).success ||
    !excerpt(project).some(line => hasSourceTerm(line.text, term.source))
  )
    return project
  const previous = project.terms.find(item => sourceTokens(item.source).join(' ') === key)
  if (!previous && project.terms.length >= TERM_LIMIT) return project
  return {
    ...project,
    terms: previous
      ? project.terms.map(item => (item === previous ? term : item))
      : [...project.terms, term],
  }
}

function hasTargetPhrase(text: string, phrase: string, language: string) {
  const lower = (value: string) => value.normalize('NFC').toLocaleLowerCase(language)
  const normalized = lower(text)
  const wanted = lower(phrase)
  if (!normalized.includes(wanted)) return false
  const boundaries =
    typeof Intl.Segmenter === 'function'
      ? new Set(
          [...new Intl.Segmenter(language, { granularity: 'word' }).segment(normalized)].map(
            part => part.index
          )
        )
      : new Set(
          [...normalized.matchAll(/[\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]/gu)].map(
            match => match.index
          )
        )
  boundaries.add(normalized.length)
  for (const start of boundaries) {
    if (normalized.startsWith(wanted, start) && boundaries.has(start + wanted.length)) return true
  }
  return false
}

export function missingTerms(project: TranslationProject, segment: Segment, sourceText: string) {
  const text = segment[segment.chosen].trim()
  if (!text) return []
  return project.terms.filter(
    term =>
      hasSourceTerm(sourceText, term.source) &&
      !hasTargetPhrase(text, term.target, project.language)
  )
}

export const filterNames = {
  all: 'Tất cả',
  empty: 'Thiếu bản dùng',
  review: 'Chờ duyệt',
  approved: 'Đã duyệt',
  flagged: 'Cần bàn',
  terms: 'Cần so thuật ngữ',
} as const
export type SegmentFilter = keyof typeof filterNames
export function findSegments(project: TranslationProject, filter: SegmentFilter, query: string) {
  const lines = excerpt(project)
  const needle = normalize(query.trim())
  return project.segments.filter((segment, i) => {
    const source = lines[i].text
    if (filter === 'empty' && segment[segment.chosen].trim()) return false
    if (filter === 'review' && (!segment[segment.chosen].trim() || segment.approved)) return false
    if (filter === 'approved' && !segment.approved) return false
    if (filter === 'flagged' && !segment.flagged) return false
    if (filter === 'terms' && !missingTerms(project, segment, source).length) return false
    return (
      !needle ||
      normalize([source, segment.literal, segment.poetic].join('\n')).includes(needle) ||
      String(segment.line) === needle
    )
  })
}

export function nextUnapproved(project: TranslationProject, cursor = project.cursor) {
  const index = project.segments.findIndex(segment => segment.line === cursor)
  const ordered = [...project.segments.slice(index + 1), ...project.segments.slice(0, index + 1)]
  return ordered.find(segment => !segment.approved)?.line
}

export function batchAlignment(project: TranslationProject, style: Style, input: string) {
  const rows = input.replace(/\r\n?/g, '\n').split('\n')
  // Editors frequently append a final newline when copying a rectangular selection.
  if (rows.length === project.segments.length + 1 && rows.at(-1) === '') rows.pop()
  if (rows.length !== project.segments.length || rows.some(row => row.length > TARGET_LIMIT))
    return null
  const additions = rows.flatMap((text, index) =>
    text.trim() && !project.segments[index][style].trim()
      ? [{ line: project.segments[index].line, text }]
      : []
  )
  return additions
}

export function applyAlignment(
  project: TranslationProject,
  style: Style,
  input: string
): TranslationProject {
  const additions = batchAlignment(project, style, input)
  if (!additions?.length) return project
  const byLine = new Map(additions.map(item => [item.line, item.text]))
  return {
    ...project,
    segments: project.segments.map(item =>
      byLine.has(item.line) ? { ...item, [style]: byLine.get(item.line)! } : item
    ),
  }
}

export function projectStats(project: TranslationProject) {
  return {
    literal: project.segments.filter(row => row.literal.trim()).length,
    poetic: project.segments.filter(row => row.poetic.trim()).length,
    approved: project.segments.filter(row => row.approved).length,
  }
}
