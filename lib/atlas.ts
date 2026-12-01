import { normalize, passageText, verses } from './kieu'
import { excerpt } from './reading-room'
import { randomFrom, shuffle } from './seeded'
import { acts, motifs, people, scenes, type Person, type Scene } from './atlas-scenes'

export const ATLAS_KEY = 'kieu-story-atlas-v1'
export const lastLine = verses[verses.length - 1].id
const ids = new Set(scenes.map(s => s.id))
export type AtlasProgress = {
  version: 1
  through: number
  last: number | null
  visits: number[]
  trail: number[]
}
export function emptyAtlas(): AtlasProgress {
  return { version: 1, through: scenes[2].end, last: null, visits: [], trail: [] }
}
export function parseAtlas(value: unknown): AtlasProgress | null {
  if (!value || typeof value !== 'object') return null
  const state = value as Partial<AtlasProgress>
  const validList = (list: unknown): list is number[] =>
    Array.isArray(list) &&
    list.length <= scenes.length &&
    list.every(id => ids.has(id)) &&
    new Set(list).size === list.length
  if (
    state.version !== 1 ||
    typeof state.through !== 'number' ||
    !Number.isInteger(state.through) ||
    state.through < 1 ||
    state.through > lastLine ||
    !(state.last === null || (typeof state.last === 'number' && ids.has(state.last))) ||
    !validList(state.visits) ||
    !validList(state.trail)
  )
    return null
  return {
    version: 1,
    through: state.through,
    last: state.last,
    visits: state.visits,
    trail: state.trail,
  }
}
export function visibleScenes(through: number) {
  return scenes.filter(s => s.end <= through)
}
export function sceneExcerpt(scene: Scene) {
  return excerpt({ start: scene.id, end: scene.end })
}
export function findScenes(
  available: Scene[],
  query: string,
  person: string,
  motif: string,
  unread: boolean,
  visits: number[]
) {
  const needle = normalize(query.trim())
  return available.filter(
    s =>
      (!person || s.cast.some(p => p === person)) &&
      (!motif || s.motifs.some(m => m === motif)) &&
      (!unread || !visits.includes(s.id)) &&
      (!needle ||
        normalize(
          [s.title, s.summary, ...s.cast.map(p => people[p]), ...s.motifs.map(m => motifs[m])].join(
            ' '
          )
        ).includes(needle))
  )
}
export function sceneAtLine(available: Scene[], line: number) {
  return available.filter(s => s.id <= line).at(-1)
}
export function knownPeople(available: Scene[]) {
  return (Object.keys(people) as Person[]).filter(person =>
    available.some(s => s.cast.includes(person))
  )
}
export function comparePeople(available: Scene[], first: Person, second: Person) {
  return {
    both: available.filter(s => s.cast.includes(first) && s.cast.includes(second)),
    firstOnly: available.filter(s => s.cast.includes(first) && !s.cast.includes(second)),
    secondOnly: available.filter(s => s.cast.includes(second) && !s.cast.includes(first)),
  }
}
export function toggleScene(
  progress: AtlasProgress,
  key: 'trail' | 'visits',
  id: number
): AtlasProgress {
  const scene = scenes.find(s => s.id === id)
  if (!scene || scene.end > progress.through) return progress
  const values = progress[key]
  return {
    ...progress,
    [key]: values.includes(id) ? values.filter(x => x !== id) : [...values, id],
  }
}
export function visibleTrail(progress: AtlasProgress) {
  const visible = new Map(visibleScenes(progress.through).map(s => [s.id, s]))
  return progress.trail.flatMap(id => {
    const s = visible.get(id)
    return s ? [s] : []
  })
}
export function moveTrail(progress: AtlasProgress, id: number, by: -1 | 1): AtlasProgress {
  // A lower spoiler limit hides some stops but keeps their positions for later.
  const active = visibleTrail(progress)
  const position = active.findIndex(s => s.id === id)
  const target = active[position + by]
  if (position < 0 || !target) return progress
  const a = progress.trail.indexOf(id),
    b = progress.trail.indexOf(target.id)
  const trail = [...progress.trail]
  trail[a] = target.id
  trail[b] = id
  return { ...progress, trail }
}
export function trailText(progress: AtlasProgress) {
  return [
    'Lộ trình đọc Truyện Kiều',
    ...visibleTrail(progress).map((s, i) =>
      [`${i + 1}. ${s.title}`, acts[s.act], s.question, passageText(sceneExcerpt(s))].join('\n')
    ),
  ].join('\n\n')
}
export function makeAtlasRound(available: Scene[], mode: 'order' | 'quote', seed: number) {
  const random = randomFrom(`atlas/${mode}/${seed}`)
  const choices = shuffle(available, random).slice(0, mode === 'order' ? 3 : 4)
  if (choices.length < 2) return null
  const answer =
    mode === 'order'
      ? Math.min(...choices.map(s => s.id))
      : choices[Math.floor(random() * choices.length)].id
  const scene = choices.find(s => s.id === answer)!
  const prompt =
    mode === 'order'
      ? 'Cảnh nào đến trước trong bản văn?'
      : sceneExcerpt(scene)
          .slice(0, 2)
          .map(v => v.text)
          .join('\n')
  return { prompt, choices, answer }
}
