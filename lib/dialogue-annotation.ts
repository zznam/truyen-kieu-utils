import { z } from 'zod'
import { normalize } from './kieu'
import { excerpt, type ReadingRange } from './reading-room'

export const DIALOGUE_KEY = 'kieu-dialogue-annotation-v1'
export const MAX_DIALOGUES = 24
export const MAX_SPEAKERS = 16
export const dialogueKinds = ['Lời thoại', 'Độc thoại', 'Lời người kể'] as const
export const dialogueConfidence = ['Chắc chắn', 'Có khả năng', 'Còn tranh luận'] as const

const id = z.string().min(1).max(80)
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(range => excerpt(range).length > 0)
const speakerSchema = z.object({ id, name: z.string().trim().min(1).max(60) })
const turnSchema = z.object({
  id,
  range: rangeSchema,
  speaker: id,
  listener: id.nullable(),
  alternative: id.nullable(),
  kind: z.enum(dialogueKinds),
  confidence: z.enum(dialogueConfidence),
  note: z.string().max(900),
})
const projectSchema = z
  .object({
    id,
    title: z.string().trim().min(1).max(100),
    range: rangeSchema,
    cast: z.array(speakerSchema).max(MAX_SPEAKERS),
    turns: z.array(turnSchema).max(40),
  })
  .refine(project => {
    const cast = new Set(project.cast.map(member => member.id))
    const names = new Set(
      project.cast.map(member => member.name.normalize('NFC').toLocaleLowerCase('vi'))
    )
    if (cast.size !== project.cast.length || names.size !== project.cast.length) return false
    const unclaimed = new Set(excerpt(project.range).map(line => line.id))
    const turnIds = new Set(project.turns.map(turn => turn.id))
    if (turnIds.size !== project.turns.length) return false
    return project.turns.every(turn => {
      if (!cast.has(turn.speaker)) return false
      if (turn.listener && (turn.speaker === turn.listener || !cast.has(turn.listener)))
        return false
      if (turn.alternative && (turn.speaker === turn.alternative || !cast.has(turn.alternative)))
        return false
      if (turn.confidence === 'Chắc chắn' && turn.alternative) return false
      return excerpt(turn.range).every(line => unclaimed.delete(line.id))
    })
  })
const bookSchema = z
  .object({
    version: z.literal(1),
    projects: z.array(projectSchema).max(MAX_DIALOGUES),
  })
  .refine(book => new Set(book.projects.map(project => project.id)).size === book.projects.length)

export type DialogueProject = z.infer<typeof projectSchema>
export type DialogueBook = z.infer<typeof bookSchema>
export type DialogueTurn = z.infer<typeof turnSchema>
export const emptyDialogue = (): DialogueBook => ({ version: 1, projects: [] })

export function parseDialogue(value: unknown): DialogueBook | null {
  return bookSchema.safeParse(value).data ?? null
}

export function saveDialogue(book: DialogueBook, project: DialogueProject): DialogueBook {
  const previous = book.projects.some(item => item.id === project.id)
  const projects = previous
    ? book.projects.map(item => (item.id === project.id ? project : item))
    : [...book.projects, project]
  return parseDialogue({ ...book, projects }) ?? book
}

export function projectMatches(project: DialogueProject, query: string) {
  return normalize([project.title, ...project.cast.map(member => member.name)].join(' ')).includes(
    normalize(query.trim())
  )
}

export function dialogueTimeline(project: DialogueProject) {
  const starts = new Map(project.turns.map(turn => [turn.range.start, turn]))
  const timeline: { range: ReadingRange; turn: DialogueTurn | null }[] = []
  const verses = excerpt(project.range)
  let cursor = 0
  while (cursor < verses.length) {
    const current = verses[cursor]
    const turn = starts.get(current.id)
    if (turn) {
      timeline.push({ range: turn.range, turn })
      cursor += excerpt(turn.range).length
      continue
    }
    const previous = timeline.at(-1)
    if (previous && !previous.turn) previous.range.end = current.id
    else timeline.push({ range: { start: current.id, end: current.id }, turn: null })
    cursor++
  }
  return timeline
}

export function dialogueSummary(project: DialogueProject) {
  const cast = project.cast.map(member => {
    const turns = project.turns.filter(turn => turn.speaker === member.id)
    return {
      ...member,
      turns: turns.length,
      lines: turns.reduce((sum, turn) => sum + excerpt(turn.range).length, 0),
      addressed: project.turns.filter(turn => turn.listener === member.id).length,
    }
  })
  return {
    cast,
    uncovered: excerpt(project.range).length - cast.reduce((sum, member) => sum + member.lines, 0),
    uncertain: project.turns.filter(turn => turn.confidence !== 'Chắc chắn').length,
  }
}

export function castName(project: DialogueProject, id: string | null) {
  return project.cast.find(member => member.id === id)?.name ?? ''
}

export function dialogueText(project: DialogueProject, speaker?: string): string {
  const blocks = dialogueTimeline(project).flatMap(({ range, turn }) => {
    if (speaker && turn?.speaker !== speaker && turn?.listener !== speaker) return []
    const label = turn ? castName(project, turn.speaker) : 'Chưa gán lời'
    const addressed = turn?.listener ? ` → ${castName(project, turn.listener)}` : ''
    const alternative = turn?.alternative
      ? ` · Cách gán khác: ${castName(project, turn.alternative)}`
      : ''
    const detail = turn ? ` · ${turn.kind} · ${turn.confidence}${alternative}` : ''
    const original = excerpt(range)
      .map(line => `${line.id}  ${line.text}`)
      .join('\n')
    return [`${label}${addressed}${detail}\n${original}`]
  })
  const subtitle = speaker ? `\nVai đọc: ${castName(project, speaker)}` : ''
  return `${project.title.replace(/[\r\n]+/g, ' ')}${subtitle}\n${blocks.join('\n\n')}\n\n— Nguyễn Du, Truyện Kiều (dòng ${project.range.start}–${project.range.end}, bản văn trong ứng dụng).\n`
}

export function sameDialogueRange(left: DialogueProject, right: DialogueProject) {
  return left.range.start === right.range.start && left.range.end === right.range.end
}

function attributions(project: DialogueProject) {
  const names = new Map<number, string>()
  for (const turn of project.turns) {
    for (const line of excerpt(turn.range)) names.set(line.id, castName(project, turn.speaker))
  }
  return names
}

export function compareDialogue(left: DialogueProject, right: DialogueProject) {
  if (!sameDialogueRange(left, right)) return []
  const first = attributions(left)
  const second = attributions(right)
  const nameKey = (name: string | null) => name?.normalize('NFC').toLocaleLowerCase('vi')
  return excerpt(left.range).map(line => {
    const a = first.get(line.id) ?? null
    const b = second.get(line.id) ?? null
    return { ...line, a, b, different: nameKey(a) !== nameKey(b) }
  })
}

export function dialogueComparisonText(left: DialogueProject, right: DialogueProject) {
  const rows = compareDialogue(left, right).filter(row => row.different)
  const names = [left.title, right.title].map(title => title.replace(/[\r\n]+/g, ' '))
  return [
    `${names[0]} / ${names[1]}`,
    ...rows.map(
      row => `Dòng ${row.id} · ${row.a ?? 'Chưa gán'} / ${row.b ?? 'Chưa gán'}\n${row.text}`
    ),
    `— Nguyễn Du, Truyện Kiều (dòng ${left.range.start}–${left.range.end}, bản văn trong ứng dụng).`,
  ].join('\n\n')
}
