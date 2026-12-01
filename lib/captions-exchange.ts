import { sourceWords } from './marginalia'
import {
  CAPTION_FILE_LIMIT,
  captionSource,
  cueText,
  parseCaptionProject,
  readTimestamp,
  timestamp,
  type CaptionProject,
  type Cue,
} from './captions'

export type SubtitleFormat = 'srt' | 'vtt'
export function subtitleName(project: CaptionProject, ext: string) {
  return `Nguyen-Du_Truyen-Kieu_dong-${project.range.start}-${project.range.end}_ban-trong-ung-dung.${ext}`
}
function vttText(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}
export function subtitles(project: CaptionProject, format: SubtitleFormat) {
  const lines: string[] = []
  if (format === 'vtt')
    lines.push(
      'WEBVTT',
      '',
      `NOTE Nguyễn Du, Truyện Kiều (dòng ${project.range.start}–${project.range.end}, bản văn trong ứng dụng)`,
      ''
    )
  const source = captionSource(project.range)
  let first = 0
  for (const [i, cue] of project.cues.entries()) {
    const text = cueText(source, first, cue.until)
    const separator = format === 'srt' ? ',' : '.'
    lines.push(
      String(i + 1),
      timestamp(cue.start, separator) + ' --> ' + timestamp(cue.end, separator),
      format === 'vtt' ? vttText(text) : text,
      ''
    )
    first = cue.until
  }
  return lines.join(format === 'srt' ? '\r\n' : '\n')
}
type ImportResult = { project: CaptionProject; error?: never } | { error: string; project?: never }
const clean = (s: string) => s.normalize('NFC').trim().replace(/\s+/gu, ' ')
export function importSubtitles(raw: string, project: CaptionProject): ImportResult {
  if (raw.length > CAPTION_FILE_LIMIT) return { error: 'Tệp phụ đề quá lớn.' }
  const blocks = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n[ \t]*\n+/)
  const vtt = blocks[0] === 'WEBVTT'
  if (vtt) blocks.shift()
  const source = captionSource(project.range)
  const cues: Cue[] = []
  let first = 0
  for (const block of blocks) {
    if (vtt && /^NOTE(?:[ \t\n]|$)/.test(block)) continue
    const rows = block.split('\n')
    if (/^\d+$/.test(rows[0])) rows.shift()
    const timing = rows.shift() ?? ''
    const arrow = timing.split(/[ \t]+-->[ \t]+/)
    if (arrow.length !== 2 || !rows.length)
      return { error: 'Cần phụ đề thuần văn bản và dòng thời gian hợp lệ.' }
    const separator = vtt ? '.' : ','
    if (!arrow.every(part => part.includes(separator)))
      return { error: 'Dấu phân cách mili giây không đúng định dạng.' }
    const start = readTimestamp(arrow[0])
    const end = readTimestamp(arrow[1])
    if (start === null || end === null)
      return { error: 'Dùng mốc giờ:phút:giây với ba chữ số mili giây.' }
    const payload = rows.join('\n')
    const text = vtt
      ? payload.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
      : payload
    const until = first + sourceWords(text).length
    if (
      first >= until ||
      until > source.tokens.length ||
      clean(cueText(source, first, until)) !== clean(text)
    )
      return { error: `Lời ở thẻ ${cues.length + 1} không khớp nguyên văn đoạn đã chọn.` }
    cues.push({ start, end, until })
    first = until
  }
  const aligned = parseCaptionProject({ ...project, cues })
  return aligned
    ? { project: aligned }
    : {
        error:
          'Phụ đề phải phủ đủ đoạn thơ, theo thứ tự, mỗi thẻ có thời lượng dương và không chồng giờ.',
      }
}
