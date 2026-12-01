import {
  MAX_SOURCES,
  addSource,
  makeRecord,
  metadataSchema,
  type Bibliography,
  type Metadata,
  type Source,
} from './bibliography'

export const MAX_RIS_BYTES = 256 * 1024
export const MAX_RIS_RECORDS = 120
type Field = { tag: string; parts: string[] }
export type RisRow = {
  line: number
  title: string
  meta: Metadata | null
  issue: string
  ignored: string[]
}
type Preview = { rows: RisRow[]; notice: string }
const types = new Map<string, Metadata['kind']>([
  ['BOOK', 'book'],
  ['JOUR', 'article'],
  ['ELEC', 'web'],
  ['WEB', 'web'],
])

// A pasted note or attachment may lose the fixed RIS columns. Keep its continuation
// lines attached to the ignored field, including when its value starts on the next line.
const privateField =
  /^\s*(N[12]|L[1-4]|C[1-8]|U[1-5]|AB|RN|AD|AN|CN|DB|DP|KW|LB)[^\S\r\n]*-[^\S\r\n]*([\s\S]*)$/i

function record(fields: Field[], line: number, problem = ''): RisRow {
  const entries = fields.map(f => ({ tag: f.tag, value: f.parts.join(' ').trim() }))
  const consumed = new Set<(typeof entries)[number]>()
  function first(...tags: string[]) {
    for (const tag of tags) {
      const entry = entries.find(e => e.tag === tag && e.value)
      if (entry) {
        consumed.add(entry)
        return entry.value
      }
    }
    return ''
  }
  const type = first('TY')
  const kind = types.get(type)
  const title = first('TI', 'T1')
  const authors = entries.filter(e => e.tag === 'AU' || e.tag === 'A1')
  for (const author of authors) consumed.add(author)
  const date = first('PY', 'DA', 'Y1')
  const year = /^([1-9]\d{3})(?:$|[/-])/.exec(date)?.[1] ?? date
  const venue = kind === 'article' ? first('JF', 'JO', 'T2', 'JA') : first('PB', 'T2')
  let edition: string
  if (kind === 'article') {
    const volume = first('VL'),
      issue = first('IS')
    edition =
      [volume && 'Tập ' + volume, issue && 'Số ' + issue].filter(Boolean).join(', ') || first('M1')
  } else {
    edition = first('ET')
  }
  let url = first('UR')
  if (!url) {
    const doi = entries.find(e => e.tag === 'DO' && /^10\.\d{4,9}\/[^\s]+$/i.test(e.value))
    if (doi) {
      consumed.add(doi)
      url =
        'https://doi.org/' +
        doi.value.replaceAll('%', '%25').replaceAll('?', '%3F').replaceAll('#', '%23')
    }
  }
  const parsed = metadataSchema.safeParse({
    kind,
    title,
    author: authors
      .map(author => author.value)
      .filter(Boolean)
      .join('; '),
    year,
    venue,
    edition,
    url,
  })
  const labels: Record<string, string> = {
    title: 'nhan đề',
    author: 'tác giả',
    year: 'năm',
    venue: 'nơi công bố',
    edition: 'ấn bản',
    url: 'địa chỉ mạng',
  }
  let issue = problem
  if (!issue && !kind) issue = 'Loại tài liệu chưa hỗ trợ: ' + type
  if (!issue && !parsed.success) {
    const invalid = parsed.error.issues.map(i => labels[String(i.path[0])] ?? String(i.path[0]))
    issue = 'Kiểm tra trường ' + [...new Set(invalid)].join(', ') + '.'
  }
  return {
    line,
    title,
    meta: !issue && parsed.success ? parsed.data : null,
    issue,
    ignored: [...new Set(entries.filter(e => !consumed.has(e)).map(e => e.tag))],
  }
}

export function readRis(text: string): Preview {
  if (new TextEncoder().encode(text).length > MAX_RIS_BYTES)
    return { rows: [], notice: 'Văn bản RIS vượt quá 256 KiB.' }
  const rows: RisRow[] = []
  let current: Field[] | null = null
  let start = 0,
    outside = false
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)
  for (const [index, raw] of lines.entries()) {
    if (!raw.trim()) continue
    const tag =
      /^\s*([A-Z][A-Z0-9])(?:[^\S\r\n]+-[^\S\r\n]*|-[^\S\r\n]+)([\s\S]*)$/i.exec(raw) ??
      privateField.exec(raw)
    const name = tag?.[1].toUpperCase()
    if (tag && name === 'TY') {
      if (current) rows.push(record(current, start, 'Thiếu dòng kết ER.'))
      if (rows.length >= MAX_RIS_RECORDS)
        return { rows: [], notice: 'Chia tệp thành từng đợt tối đa 120 tài liệu.' }
      current = [{ tag: 'TY', parts: [tag[2].trim()] }]
      start = index + 1
    } else if (!current) {
      outside = true
    } else if (tag && name === 'ER') {
      rows.push(record(current, start, tag[2].trim() ? 'Dòng kết ER phải để trống.' : ''))
      current = null
    } else if (tag && name) {
      current.push({ tag: name, parts: [tag[2].trim()] })
    } else {
      current[current.length - 1].parts.push(raw.trim())
    }
  }
  if (current) rows.push(record(current, start, 'Thiếu dòng kết ER.'))
  const notice = !rows.length
    ? 'Không thấy tài liệu bắt đầu bằng TY.'
    : outside
      ? 'Đã bỏ qua nội dung ngoài cặp TY và ER.'
      : ''
  return { rows, notice }
}

function recordKey(m: Metadata) {
  // Bibliographic text can differ in case/canonical composition. URL paths are case-sensitive.
  const text = [m.kind, m.title, m.author, m.year, m.venue, m.edition].map(v =>
    v.normalize('NFC').trim().toLocaleLowerCase('vi')
  )
  return JSON.stringify([...text, m.url])
}
export function risChoices(rows: RisRow[], sources: Source[]) {
  const existing = new Set(sources.map(s => recordKey(s.meta))),
    seen = new Set<string>()
  return rows.map(row => {
    if (!row.meta) return row.issue
    const key = recordKey(row.meta)
    if (existing.has(key)) return 'Đã có trong tủ'
    if (seen.has(key)) return 'Trùng mục trước trong tệp'
    seen.add(key)
    return ''
  })
}
export function importRis(library: Bibliography, selected: { id: string; meta: Metadata }[]) {
  const existing = new Set(library.sources.map(s => recordKey(s.meta)))
  const additions = selected.filter(({ meta }) => {
    const key = recordKey(meta)
    if (existing.has(key)) return false
    existing.add(key)
    return true
  })
  if (library.sources.length + additions.length > MAX_SOURCES) return library
  let result = library
  for (const { id, meta } of additions) {
    const next = addSource(result, makeRecord(id, meta))
    if (next === result) return library
    result = next
  }
  return result
}
