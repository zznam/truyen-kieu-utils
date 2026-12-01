import { z } from 'zod'
import { excerpt, type ReadingRange } from './reading-room'

// Destinations receive only the public line IDs of the selected edition range.
export const activities = {
  prosody: ['Khảo sát thi luật', 'Tìm hai tiếng nối vần và đối chiếu dấu thanh trong đoạn.'],
  lexicon: ['Lập mục từ', 'Chọn một từ cần giải nghĩa và giữ lại câu thơ làm ví dụ.'],
  marginalia: ['Chú giải cụm thơ', 'Đánh dấu một cụm từ gợi nhiều cách hiểu và ghi lời chú.'],
  translation: ['Đối dịch nguyên tác', 'Thử một cách chuyển nghĩa và đối chiếu với dòng gốc.'],
  recitation: ['Tập ngâm đoạn thơ', 'Chọn chỗ lấy hơi và thử một lượt ngâm thành tiếng.'],
  sources: ['Tra tài liệu tham khảo', 'Gắn một tài liệu đã đọc với những dòng thơ liên quan.'],
  essay: ['Viết lời lập luận', 'Dùng câu thơ trong đoạn làm dẫn chứng cho một luận điểm.'],
  'word-patterns': [
    'Khảo sát mẫu từ',
    'Tìm một cụm lặp hoặc một tiếng thường đi cùng từ đang xét.',
  ],
  rubrics: ['Đánh giá bài đọc', 'Chọn tiêu chí và ghi nhận dẫn chứng cho nhận xét của mình.'],
  adaptation: [
    'Chuyển thể đoạn thơ',
    'Viết một cảnh diễn rồi ghi lại quyết định chuyển thể từ nguyên tác.',
  ],
  captions: ['Căn phụ đề', 'Chia đoạn thành lượt phụ đề và đặt thời điểm xuất hiện.'],
  cloze: ['Soạn bài điền khuyết', 'Chọn những tiếng cần nhớ và thử điền lại đoạn thơ.'],
  motifs: [
    'Theo dấu mô-típ',
    'Đánh dấu nơi một hình ảnh trở lại và đối chiếu với lần xuất hiện trước.',
  ],
  jigsaw: [
    'Học theo nhóm ghép mảnh',
    'Chuẩn bị phần của nhóm chuyên gia rồi chia sẻ trong nhóm ghép.',
  ],
  'narrative-time': [
    'Đối chiếu thời gian tự sự',
    'Phân biệt thứ tự kể với thứ tự diễn ra của sự việc.',
  ],
  ebooks: ['Đóng ấn bản đọc', 'Giữ đoạn thơ thành một cuốn sách có thể mở ngoại tuyến.'],
  'character-web': [
    'Nối quan hệ nhân vật',
    'Dùng đoạn thơ làm căn cứ cho một liên hệ giữa hai nhân vật.',
  ],
  'exit-tickets': [
    'Phản hồi cuối buổi',
    'Chọn một dòng thơ và ghi lại điều đã hiểu hoặc còn băn khoăn.',
  ],
  erasure: ['Viết thơ lược chữ', 'Giữ lại những tiếng trong nguyên tác để lập một bài thơ mới.'],
  facsimiles: [
    'Đối chiếu ảnh bản',
    'Khoanh vùng trên ảnh trang sách và nối với dòng thơ tương ứng.',
  ],
  crosswords: ['Giải ô chữ từ thơ', 'Tìm các tiếng trong nguyên tác để soạn hoặc giải ô chữ.'],
  'peer-review': ['Góp ý cho bạn đọc', 'Đọc bài được giao và viết góp ý dựa trên một dòng thơ.'],
} as const

export type Activity = keyof typeof activities
export type StudyPath = ReadingRange & { steps: Activity[] }
export const activityIds = Object.keys(activities) as Activity[]
const presets = {
  sound: ['prosody', 'recitation'],
  meaning: ['lexicon', 'marginalia', 'translation'],
  argument: ['marginalia', 'sources', 'essay'],
  performance: ['recitation', 'captions', 'cloze'],
  motif: ['motifs', 'marginalia', 'essay'],
} satisfies Record<string, Activity[]>
export const studyPresets = presets
export const defaultPath: StudyPath = { start: 1, end: 4, steps: presets.sound }
export const STUDY_PATH_KEY = 'kieu-study-path-v1'
export const PATH_HISTORY_LIMIT = 30

const activity = z.enum(activityIds as [Activity, ...Activity[]])
const uniqueSteps = z
  .array(activity)
  .max(activityIds.length)
  .refine(steps => new Set(steps).size === steps.length)
const pathSchema = z
  .object({
    start: z.number().int(),
    end: z.number().int(),
    steps: uniqueSteps.refine(steps => steps.length > 0),
  })
  .refine(path => excerpt(path).length > 0)

export function readPathQuery(query: string): StudyPath | null {
  const params = new URLSearchParams(query)
  if (!params.has('from') && !params.has('to') && !params.has('steps')) return defaultPath
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  if (!/^\d+$/.test(from) || !/^\d+$/.test(to)) return null
  const parsed = pathSchema.safeParse({
    start: Number(from),
    end: Number(to),
    steps: params.has('steps') ? params.get('steps')!.split(',') : defaultPath.steps,
  })
  return parsed.success ? parsed.data : null
}

export function pathUrl(path: StudyPath) {
  const query = new URLSearchParams({
    from: String(path.start),
    to: String(path.end),
    steps: path.steps.join(','),
  })
  return '/study-path?' + query
}

export function moveStep(steps: Activity[], index: number, offset: -1 | 1) {
  const target = index + offset
  if (index < 0 || index >= steps.length || target < 0 || target >= steps.length) return steps
  const next = [...steps]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

const recordSchema = z
  .object({ path: pathSchema, done: uniqueSteps })
  .refine(record => record.done.every(step => record.path.steps.includes(step)))
const storeSchema = z.object({
  version: z.literal(1),
  records: z
    .array(recordSchema)
    .max(PATH_HISTORY_LIMIT)
    .refine(
      records => new Set(records.map(record => pathUrl(record.path))).size === records.length
    ),
})
export type PathBook = z.infer<typeof storeSchema>
export const newPathBook = (): PathBook => ({ version: 1, records: [] })
export function parsePathBook(raw: unknown): PathBook | null {
  const parsed = storeSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}

export function markStep(
  book: PathBook,
  path: StudyPath,
  step: Activity,
  checked: boolean
): PathBook {
  if (!path.steps.includes(step)) return book
  const key = pathUrl(path)
  const existing = book.records.find(record => pathUrl(record.path) === key)
  const done = new Set(existing?.done)
  if (done.has(step) === checked) return book
  if (checked) done.add(step)
  else done.delete(step)
  const others = book.records.filter(record => pathUrl(record.path) !== key)
  const records = done.size
    ? [{ path, done: path.steps.filter(id => done.has(id)) }, ...others]
    : others
  return { version: 1, records: records.slice(0, PATH_HISTORY_LIMIT) }
}
