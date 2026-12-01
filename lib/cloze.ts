import { z } from 'zod'
import { normalize, type Verse } from './kieu'
import { sourceWords } from './marginalia'
import { excerpt, rangeKey, type ReadingRange } from './reading-room'

export const CLOZE_KEY = 'kieu-cloze-author-v1'
export const CLOZE_LIMITS = { sections: 6, blanks: 48, fileBytes: 120_000 } as const
const sectionSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(r => excerpt(r).length > 0)
const blankSchema = z.object({
  line: z.number().int(),
  index: z.number().int().nonnegative(),
  clue: z.string().max(120),
})
export type Blank = z.infer<typeof blankSchema>
export const blankKey = (b: Pick<Blank, 'line' | 'index'>) => b.line + '/' + b.index
const activitySchema = z
  .object({
    title: z.string().max(100),
    instruction: z.string().max(480),
    matching: z.enum(['exact', 'loose']),
    hints: z.enum(['off', 'initial', 'clue']),
    bank: z.boolean(),
    sections: z.array(sectionSchema).max(CLOZE_LIMITS.sections),
    blanks: z.array(blankSchema).max(CLOZE_LIMITS.blanks),
  })
  .refine(a => {
    const lines = a.sections.flatMap(excerpt)
    const index = new Map(lines.map(l => [l.id, l.text]))
    if (index.size !== lines.length || new Set(a.blanks.map(blankKey)).size !== a.blanks.length)
      return false
    return a.blanks.every(b => sourceWords(index.get(b.line) ?? '')[b.index] !== undefined)
  })
export type Activity = z.infer<typeof activitySchema>
const draftSchema = z.object({
  version: z.literal(1),
  activity: activitySchema,
  teacherNote: z.string().max(700),
})
export type ClozeDraft = z.infer<typeof draftSchema>
export function initialDraft(): ClozeDraft {
  return {
    version: 1,
    teacherNote: '',
    activity: {
      title: 'Điền tiếng trong đoạn Kiều',
      instruction: 'Điền một tiếng vào mỗi ô theo nguyên tác.',
      matching: 'exact',
      hints: 'initial',
      bank: false,
      sections: [],
      blanks: [],
    },
  }
}
export function parseDraft(value: unknown): ClozeDraft | null {
  const r = draftSchema.safeParse(value)
  return r.success ? r.data : null
}
export function isPlayable(activity: Activity) {
  return !!(activity.title.trim() && activity.blanks.length)
}
export function activityFile(activity: Activity) {
  return JSON.stringify(
    { format: 'kieu-cloze-activity', version: 1, edition: 'truyen-kieu-utils-v1', activity },
    null,
    2
  )
}
export function readActivity(value: unknown): Activity | null {
  const parsed = z
    .object({
      format: z.literal('kieu-cloze-activity'),
      version: z.literal(1),
      edition: z.literal('truyen-kieu-utils-v1'),
      activity: activitySchema,
    })
    .safeParse(value)
  return parsed.success && isPlayable(parsed.data.activity) ? parsed.data.activity : null
}
export function appendSection(a: Activity, range: ReadingRange): Activity {
  const lines = excerpt(range)
  const used = new Set(a.sections.flatMap(excerpt).map(l => l.id))
  if (
    !lines.length ||
    a.sections.length >= CLOZE_LIMITS.sections ||
    lines.some(l => used.has(l.id))
  )
    return a
  return { ...a, sections: [...a.sections, { start: range.start, end: range.end }] }
}
export function removeSection(a: Activity, range: ReadingRange, shown: Blank[]): Activity {
  if (!a.sections.some(s => rangeKey(s) === rangeKey(range))) return a
  const ids = new Set(excerpt(range).map(v => v.id))
  const blanks = a.blanks.filter(b => ids.has(b.line))
  if (JSON.stringify(blanks) !== JSON.stringify(shown)) return a
  return {
    ...a,
    sections: a.sections.filter(s => rangeKey(s) !== rangeKey(range)),
    blanks: a.blanks.filter(b => !ids.has(b.line)),
  }
}
export function moveSectionUp(a: Activity, range: ReadingRange) {
  const i = a.sections.findIndex(s => rangeKey(s) === rangeKey(range))
  if (i < 1) return a
  const sections = [...a.sections]
  ;[sections[i - 1], sections[i]] = [sections[i], sections[i - 1]]
  return { ...a, sections }
}
export function selectBlank(
  a: Activity,
  line: number,
  index: number,
  selected: boolean,
  shownClue?: string
): Activity {
  const word = a.sections.flatMap(excerpt).find(v => v.id === line)
  if (!word || !Number.isInteger(index) || !sourceWords(word.text)[index]) return a
  const key = blankKey({ line, index })
  const current = a.blanks.find(b => blankKey(b) === key)
  if (!selected && current && shownClue !== undefined && current.clue !== shownClue) return a
  if (!!current === selected || (selected && a.blanks.length >= CLOZE_LIMITS.blanks)) return a
  return {
    ...a,
    blanks: selected
      ? [...a.blanks, { line, index, clue: '' }]
      : a.blanks.filter(b => blankKey(b) !== key),
  }
}
// Compare the field the teacher saw; edits elsewhere in the draft can safely coexist.
export function editActivityText(
  current: Activity,
  field: 'title' | 'instruction',
  shown: string,
  next: string
): Activity {
  if (current[field] !== shown || next.length > (field === 'title' ? 100 : 480)) return current
  return { ...current, [field]: next }
}
export function editBlankClue(current: Activity, shown: Blank, next: string): Activity {
  const blank = current.blanks.find(b => blankKey(b) === blankKey(shown))
  if (!blank || blank.clue !== shown.clue || next.length > 120) return current
  return { ...current, blanks: current.blanks.map(b => (b === blank ? { ...b, clue: next } : b)) }
}
export function editTeacherNote(current: ClozeDraft, shown: string, next: string): ClozeDraft {
  return current.teacherNote === shown && next.length <= 700
    ? { ...current, teacherNote: next }
    : current
}
export function lineParts(line: Verse) {
  const tokens = sourceWords(line.text)
  return tokens.map((t, i) => ({
    word: t.text,
    prefix: i === 0 ? line.text.slice(0, t.offset) : '',
    after: line.text.slice(t.end, tokens[i + 1]?.offset ?? line.text.length),
    index: i,
  }))
}
export type Question = Blank & { number: number; answer: string; context: string }
export function questions(a: Activity): Question[] {
  const blanks = new Map(a.blanks.map(b => [blankKey(b), b]))
  const items: Question[] = []
  for (const line of a.sections.flatMap(excerpt)) {
    for (const [index, t] of sourceWords(line.text).entries()) {
      const b = blanks.get(blankKey({ line: line.id, index }))
      if (b) items.push({ ...b, number: items.length + 1, answer: t.text, context: line.text })
    }
  }
  return items
}
export function hintFor(q: Question, a: Activity) {
  if (a.hints === 'initial') return 'Chữ đầu: ' + q.answer.normalize('NFC').slice(0, 1)
  return a.hints === 'clue' ? q.clue.trim() : ''
}
export function wordBank(qs: Question[]) {
  return qs.map(q => q.answer).sort((a, b) => a.localeCompare(b, 'vi'))
}
export type Responses = Record<string, string>
export function grade(a: Activity, qs: Question[], answers: Responses) {
  function compare(text: string) {
    const n = text.trim().normalize('NFC').toLocaleLowerCase('vi')
    return a.matching === 'loose' ? normalize(n) : n
  }
  return qs.map(q => {
    const entered = (answers[blankKey(q)] ?? '').trim()
    const result = !entered ? 'empty' : compare(entered) === compare(q.answer) ? 'correct' : 'wrong'
    return { q, entered, result }
  })
}
export function clozePaper(a: Activity, teacherKey: boolean) {
  const qs = questions(a)
  const byWord = new Map(qs.map(q => [blankKey(q), q]))
  const sections = a.sections.map(r =>
    [
      'Dòng ' + r.start + '–' + r.end,
      ...excerpt(r).map(line =>
        lineParts(line)
          .map(p => {
            const question = byWord.get(blankKey({ line: line.id, index: p.index }))
            return p.prefix + (question ? '[' + question.number + '] ______' : p.word) + p.after
          })
          .join('')
      ),
    ].join('\n')
  )
  const credit = 'Nguyễn Du, Truyện Kiều · số dòng thuộc bản văn trong ứng dụng.'
  const additions = teacherKey
    ? ['Đáp án', ...qs.map(q => q.number + '. ' + q.answer + ' · dòng ' + q.line)]
    : []
  return [
    a.title,
    a.instruction,
    ...sections,
    credit,
    a.bank ? 'Ngân hàng tiếng: ' + wordBank(qs).join(' · ') : '',
    ...additions,
  ]
    .filter(Boolean)
    .join('\n\n')
}
