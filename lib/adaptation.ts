import { z } from 'zod'
import { excerpt, type ReadingRange } from './reading-room'

export const ADAPTATION_KEY = 'kieu-adaptation-v1'
export const LIMIT = {
  projects: 8,
  scenes: 12,
  cast: 16,
  beats: 24,
  text: 600,
  name: 80,
  fileBytes: 5_000_000,
}
export const approaches = {
  retain: 'Giữ tình huống',
  shift: 'Đổi điểm nhìn',
  transpose: 'Đổi bối cảnh',
  invent: 'Thêm tình tiết',
} as const
const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/)
const shortText = z.string().max(LIMIT.name)
const prose = z.string().max(LIMIT.text)
const roleSchema = z.object({ id, name: shortText, objective: prose })
const beatSchema = z.object({
  id,
  line: z.number().int(),
  role: id.nullable(),
  dialogue: prose,
  direction: prose,
  quote: z.boolean(),
  approach: z.enum(['retain', 'shift', 'transpose', 'invent']),
  reasoning: prose,
})
const sceneSchema = z.object({
  id,
  title: shortText,
  setting: prose,
  conflict: prose,
  beats: z.array(beatSchema).max(LIMIT.beats),
})
const projectSchema = z
  .object({
    id,
    title: shortText,
    author: shortText,
    start: z.number().int(),
    end: z.number().int(),
    cast: z.array(roleSchema).max(LIMIT.cast),
    scenes: z.array(sceneSchema).min(1).max(LIMIT.scenes),
  })
  .refine(p => {
    const lines = new Set(excerpt(p).map(v => v.id))
    const roles = new Set(p.cast.map(r => r.id))
    const beats = p.scenes.flatMap(s => s.beats)
    return (
      lines.size > 0 &&
      roles.size === p.cast.length &&
      new Set(p.scenes.map(s => s.id)).size === p.scenes.length &&
      new Set(beats.map(b => b.id)).size === beats.length &&
      beats.every(b => lines.has(b.line) && (!b.role || roles.has(b.role)))
    )
  })
const shelfSchema = z
  .object({ version: z.literal(1), projects: z.array(projectSchema).max(LIMIT.projects) })
  .refine(s => new Set(s.projects.map(p => p.id)).size === s.projects.length)
export type Role = z.infer<typeof roleSchema>
export type Beat = z.infer<typeof beatSchema>
export type Scene = z.infer<typeof sceneSchema>
export type Adaptation = z.infer<typeof projectSchema>
export type Shelf = z.infer<typeof shelfSchema>
export type EditProject = (fn: (p: Adaptation) => Adaptation) => boolean
export const emptyAdaptations = (): Shelf => ({ version: 1, projects: [] })
export const parseAdaptations = (value: unknown) => shelfSchema.safeParse(value).data ?? null
function emptyScene(id: string, title: string): Scene {
  return { id, title, setting: '', conflict: '', beats: [] }
}
export function newAdaptation(id: string, title: string, source: ReadingRange): Adaptation | null {
  const next: Adaptation = {
    id,
    title: title.trim(),
    author: '',
    ...source,
    cast: [],
    scenes: [emptyScene('first', 'Cảnh mở màn')],
  }
  return next.title && projectSchema.safeParse(next).success ? next : null
}
export function addProject(shelf: Shelf, project: Adaptation) {
  if (shelf.projects.length >= LIMIT.projects || shelf.projects.some(p => p.id === project.id))
    return shelf
  return { ...shelf, projects: [...shelf.projects, project] }
}
export function editProject(
  shelf: Shelf,
  projectId: string,
  fn: (p: Adaptation) => Adaptation
): Shelf {
  const current = shelf.projects.find(p => p.id === projectId)
  if (!current) return shelf
  const next = fn(current)
  return next === current
    ? shelf
    : { ...shelf, projects: shelf.projects.map(p => (p.id === projectId ? next : p)) }
}
export function addScene(p: Adaptation, id: string, title: string) {
  if (p.scenes.length >= LIMIT.scenes || !title.trim() || p.scenes.some(s => s.id === id)) return p
  return { ...p, scenes: [...p.scenes, emptyScene(id, title.trim().slice(0, LIMIT.name))] }
}
export function editScene(p: Adaptation, id: string, fn: (s: Scene) => Scene) {
  const current = p.scenes.find(s => s.id === id)
  if (!current) return p
  const next = fn(current)
  return next === current ? p : { ...p, scenes: p.scenes.map(s => (s.id === id ? next : s)) }
}
export function shift<T extends { id: string }>(list: T[], id: string, delta: 1 | -1): T[] {
  const at = list.findIndex(item => item.id === id)
  if (at < 0 || at + delta < 0 || at + delta >= list.length) return list
  const next = [...list]
  next.splice(at + delta, 0, ...next.splice(at, 1))
  return next
}
export function addBeat(p: Adaptation, sceneId: string, id: string, line: number) {
  if (!excerpt(p).some(v => v.id === line) || p.scenes.some(s => s.beats.some(b => b.id === id)))
    return p
  return editScene(p, sceneId, s =>
    s.beats.length >= LIMIT.beats
      ? s
      : {
          ...s,
          beats: [
            ...s.beats,
            {
              id,
              line,
              role: null,
              dialogue: '',
              direction: '',
              quote: false,
              approach: 'retain',
              reasoning: '',
            },
          ],
        }
  )
}
export function reviseBeat(
  p: Adaptation,
  sceneId: string,
  id: string,
  patch: Partial<Omit<Beat, 'id'>>
) {
  if (patch.line !== undefined && !excerpt(p).some(v => v.id === patch.line)) return p
  if (patch.role && !p.cast.some(r => r.id === patch.role)) return p
  return editScene(p, sceneId, s => {
    const current = s.beats.find(b => b.id === id)
    if (!current) return s
    const next = { ...current, ...patch }
    return beatSchema.safeParse(next).success
      ? { ...s, beats: s.beats.map(b => (b.id === id ? next : b)) }
      : s
  })
}
export function transferBeat(p: Adaptation, from: string, id: string, to: string) {
  const beat = p.scenes.find(s => s.id === from)?.beats.find(b => b.id === id)
  const target = p.scenes.find(s => s.id === to)
  if (from === to || !beat || !target || target.beats.length >= LIMIT.beats) return p
  return {
    ...p,
    scenes: p.scenes.map(s => {
      if (s.id === from) return { ...s, beats: s.beats.filter(b => b.id !== id) }
      if (s.id === to) return { ...s, beats: [...s.beats, beat] }
      return s
    }),
  }
}
export function addRole(p: Adaptation, id: string, name: string) {
  const label = name.trim()
  if (
    !label ||
    label.length > LIMIT.name ||
    p.cast.length >= LIMIT.cast ||
    p.cast.some(
      r => r.id === id || r.name.trim().toLocaleLowerCase('vi') === label.toLocaleLowerCase('vi')
    )
  )
    return p
  return { ...p, cast: [...p.cast, { id, name: label, objective: '' }] }
}
// A confirmation applies to the version on screen. The browser store can
// already contain another tab's edits when the user closes the dialog.
function unchanged<T>(current: T | undefined, displayed: T) {
  return (
    current !== undefined &&
    (current === displayed || JSON.stringify(current) === JSON.stringify(displayed))
  )
}
export function removeProject(shelf: Shelf, displayed: Adaptation): Shelf {
  if (
    !unchanged(
      shelf.projects.find(p => p.id === displayed.id),
      displayed
    )
  )
    return shelf
  return { ...shelf, projects: shelf.projects.filter(p => p.id !== displayed.id) }
}
export function removeEmptyScene(p: Adaptation, displayed: Scene): Adaptation {
  const current = p.scenes.find(s => s.id === displayed.id)
  if (p.scenes.length < 2 || displayed.beats.length || !unchanged(current, displayed)) return p
  return { ...p, scenes: p.scenes.filter(s => s.id !== displayed.id) }
}
export function removeBeat(p: Adaptation, scene: string, displayed: Beat): Adaptation {
  return editScene(p, scene, s =>
    unchanged(
      s.beats.find(b => b.id === displayed.id),
      displayed
    )
      ? { ...s, beats: s.beats.filter(b => b.id !== displayed.id) }
      : s
  )
}
function roleCues(p: Adaptation, id: string) {
  return p.scenes.flatMap(s =>
    s.beats.filter(b => b.role === id).map(b => ({ scene: s.id, beat: b }))
  )
}
export function retireRole(p: Adaptation, displayed: Adaptation, id: string) {
  const seen = displayed.cast.find(r => r.id === id)
  if (
    !seen ||
    !unchanged(
      p.cast.find(r => r.id === id),
      seen
    ) ||
    !unchanged(roleCues(p, id), roleCues(displayed, id))
  )
    return p
  return {
    ...p,
    cast: p.cast.filter(r => r.id !== id),
    scenes: p.scenes.map(s => ({
      ...s,
      beats: s.beats.map(b => (b.role === id ? { ...b, role: null } : b)),
    })),
  }
}
export function backupProject(p: Adaptation) {
  return JSON.stringify({ format: 'kieu-stage-adaptation', version: 1, project: p })
}
export function readProjectFile(text: string, freshId: string): Adaptation | null {
  if (text.length > LIMIT.fileBytes || !id.safeParse(freshId).success) return null
  try {
    const file = z
      .object({
        format: z.literal('kieu-stage-adaptation'),
        version: z.literal(1),
        project: projectSchema,
      })
      .safeParse(JSON.parse(text))
    return file.success ? { ...file.data.project, id: freshId } : null
  } catch {
    return null
  }
}
