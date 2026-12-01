import { z } from 'zod'
import { normalize } from './kieu'
import { excerpt, type ReadingRange } from './reading-room'

export const GRID = 10000
export const MAX_REGIONS = 80
export const IMAGE_BYTES = 12 * 1024 * 1024
export const FILE_BYTES = 512 * 1024
export const SOURCE_EDITION = 'truyen-kieu-utils-v1'
export type Turn = 0 | 90 | 180 | 270
export type Point = { x: number; y: number }
export type Box = Point & { w: number; h: number }
const coordinate = z.number().int().min(0).max(GRID)
const boxSchema = z
  .object({ x: coordinate, y: coordinate, w: coordinate.positive(), h: coordinate.positive() })
  .refine(b => b.x + b.w <= GRID && b.y + b.h <= GRID)
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(r => excerpt(r).length > 0)
const rotationSchema = z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)])
export function supportedDimensions(width: number, height: number) {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width > 0 &&
    height > 0 &&
    width <= 8192 &&
    height <= 8192 &&
    width * height <= 16_000_000
  )
}
const imageSchema = z
  .object({
    digest: z.string().regex(/^[0-9a-f]{64}$/),
    width: z.number().int(),
    height: z.number().int(),
  })
  .refine(i => supportedDimensions(i.width, i.height))
export type ImageRef = z.infer<typeof imageSchema>
const publicRegion = z.object({ label: z.string().max(100), range: rangeSchema, box: boxSchema })
const privateRegion = publicRegion.extend({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  note: z.string().max(800),
})
export type Region = z.infer<typeof privateRegion>
const pageFields = {
  edition: z.string().max(120),
  page: z.string().max(80),
  collection: z.string().max(200),
  turn: rotationSchema,
}
const privateSchema = z
  .object({
    format: z.literal('kieu-facsimile-draft-v1'),
    sourceEdition: z.literal(SOURCE_EDITION),
    ...pageFields,
    image: imageSchema.nullable(),
    note: z.string().max(1500),
    regions: z.array(privateRegion).max(MAX_REGIONS),
  })
  .refine(
    p =>
      (!!p.image || p.regions.length === 0) &&
      new Set(p.regions.map(r => r.id)).size === p.regions.length
  )
export type PageDraft = z.infer<typeof privateSchema>
export const SOURCE_CREDIT = 'Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.'
const publicSchema = z.object({
  format: z.literal('kieu-facsimile-alignment-v1'),
  attribution: z.literal(SOURCE_CREDIT),
  sourceEdition: z.literal(SOURCE_EDITION),
  coordinates: z.literal('top-left-unrotated-10000'),
  ...pageFields,
  edition: z.string().trim().min(1).max(120),
  page: z.string().trim().min(1).max(80),
  image: imageSchema,
  regions: z.array(publicRegion).min(1).max(MAX_REGIONS),
})
export function emptyPage(): PageDraft {
  return {
    format: 'kieu-facsimile-draft-v1',
    sourceEdition: SOURCE_EDITION,
    image: null,
    edition: '',
    page: '',
    collection: '',
    turn: 0,
    note: '',
    regions: [],
  }
}
export function publicManifest(project: PageDraft) {
  return (
    publicSchema.safeParse({
      format: 'kieu-facsimile-alignment-v1',
      attribution: SOURCE_CREDIT,
      sourceEdition: SOURCE_EDITION,
      coordinates: 'top-left-unrotated-10000',
      edition: project.edition,
      page: project.page,
      collection: project.collection,
      turn: project.turn,
      image: project.image,
      regions: project.regions.map(({ label, box, range }) => ({ label, box, range })),
    }).data ?? null
  )
}
export function reopenManifest(value: unknown): PageDraft | null {
  const m = publicSchema.safeParse(value).data
  if (!m) return null
  return {
    ...emptyPage(),
    image: m.image,
    edition: m.edition,
    page: m.page,
    collection: m.collection,
    turn: m.turn,
    regions: m.regions.map((r, i) => ({ ...r, id: 'vung-' + (i + 1), note: '' })),
  }
}
export function sameImage(a: ImageRef | null, b: ImageRef | null) {
  return !!a && !!b && a.digest === b.digest && a.width === b.width && a.height === b.height
}
export function validBox(b: Box) {
  return boxSchema.safeParse(b).success
}
export function reverseTurn(turn: Turn): Turn {
  return ((360 - turn) % 360) as Turn
}
export function turnPoint(p: Point, turn: Turn): Point {
  switch (turn) {
    case 90:
      return { x: GRID - p.y, y: p.x }
    case 180:
      return { x: GRID - p.x, y: GRID - p.y }
    case 270:
      return { x: p.y, y: GRID - p.x }
    default:
      return p
  }
}
export function between(a: Point, b: Point): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  }
}
export function displayBox(box: Box, turn: Turn) {
  return between(turnPoint(box, turn), turnPoint({ x: box.x + box.w, y: box.y + box.h }, turn))
}
export function pointerPosition(
  x: number,
  y: number,
  bounds: { left: number; top: number; width: number; height: number },
  turn: Turn
) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || bounds.width <= 0 || bounds.height <= 0)
    return null
  const clamp = (ratio: number) => Math.round(Math.max(0, Math.min(1, ratio)) * GRID)
  return turnPoint(
    { x: clamp((x - bounds.left) / bounds.width), y: clamp((y - bounds.top) / bounds.height) },
    reverseTurn(turn)
  )
}
export function percentValue(text: string) {
  if (!/^\d{1,3}(?:[.,]\d{1,2})?$/.test(text.trim())) return NaN
  return Math.round(Number(text.trim().replace(',', '.')) * 100)
}
export function regionsMatching(regions: Region[], query: string) {
  const term = normalize(query.trim())
  if (!term) return regions
  return regions.filter(r =>
    /^\d+$/.test(term)
      ? excerpt(r.range).some(line => line.id === Number(term))
      : normalize(r.label).includes(term)
  )
}
export function overlap(a: Box, b: Box) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}
export function citationSummary(regions: Region[]) {
  const counts = new Map<number, number>()
  for (const r of regions)
    for (const line of excerpt(r.range)) counts.set(line.id, (counts.get(line.id) ?? 0) + 1)
  return {
    unique: counts.size,
    repeated: [...counts]
      .filter(([, count]) => count > 1)
      .map(([id]) => id)
      .sort((a, b) => a - b),
  }
}
export function moveRegion(regions: Region[], id: string, delta: -1 | 1) {
  const i = regions.findIndex(r => r.id === id),
    j = i + delta
  if (i < 0 || j < 0 || j >= regions.length) return regions
  const next = [...regions]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}
export function placedRegion(regions: Region[], region: Region) {
  if (!privateRegion.safeParse(region).success) return regions
  const existing = regions.some(r => r.id === region.id)
  if (!existing && regions.length >= MAX_REGIONS) return regions
  return existing ? regions.map(r => (r.id === region.id ? region : r)) : [...regions, region]
}
export type RegionForm = {
  label: string
  from: string
  to: string
  x: string
  y: string
  w: string
  h: string
  note: string
}
export function formFrom(range: ReadingRange, region?: Region): RegionForm {
  const b = region?.box ?? { x: 1000, y: 1000, w: 3000, h: 1500 }
  const source = region?.range ?? range
  return {
    from: String(source.start),
    to: String(source.end),
    label: region?.label ?? '',
    note: region?.note ?? '',
    x: String(b.x / 100),
    y: String(b.y / 100),
    w: String(b.w / 100),
    h: String(b.h / 100),
  }
}
export function sameForm(a: RegionForm, b: RegionForm) {
  return (Object.keys(a) as (keyof RegionForm)[]).every(key => a[key] === b[key])
}
export function formRange(form: RegionForm) {
  return {
    start: /^\d+$/.test(form.from) ? Number(form.from) : NaN,
    end: /^\d+$/.test(form.to) ? Number(form.to) : NaN,
  }
}
export function formBox(form: RegionForm) {
  return {
    x: percentValue(form.x),
    y: percentValue(form.y),
    w: percentValue(form.w),
    h: percentValue(form.h),
  }
}

const formSchema = z.object({
  label: z.string().max(100),
  from: z.string().max(5),
  to: z.string().max(5),
  x: z.string().max(7),
  y: z.string().max(7),
  w: z.string().max(7),
  h: z.string().max(7),
  note: z.string().max(800),
})
const workingSchema = z
  .object({
    format: z.literal('kieu-facsimile-work-v1'),
    project: privateSchema,
    selected: z.string().max(80),
    form: formSchema,
    baseRange: rangeSchema,
  })
  .refine(s => !s.selected || s.project.regions.some(r => r.id === s.selected))
export function workingFile(
  project: PageDraft,
  selected: string,
  form: RegionForm,
  baseRange: ReadingRange
) {
  return { format: 'kieu-facsimile-work-v1' as const, project, selected, form, baseRange }
}
export function readWorkingFile(v: unknown) {
  return workingSchema.safeParse(v).data ?? null
}
