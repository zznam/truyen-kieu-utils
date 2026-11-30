import { doneLines, rangeLength, type Plan } from './reading-plan'
import { shiftDay } from './gamification'

function calendarText(value: string) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/[\r\n]+/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}
// iCalendar limits each physical content line to 75 octets, including continuation whitespace.
function fold(value: string) {
  let result = '',
    used = 0
  for (const char of value) {
    const point = char.codePointAt(0)!
    const bytes = point < 0x80 ? 1 : point < 0x800 ? 2 : point < 0x10000 ? 3 : 4
    if (used + bytes > 75) {
      result += '\r\n '
      used = 1
    }
    result += char
    used += bytes
  }
  return result
}
export function calendarFile(plan: Plan, pendingOnly: boolean, stamp: Date, origin: string) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kieu//Lich doc Kieu//VI',
    'CALSCALE:GREGORIAN',
  ]
  const timestamp = stamp
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
  for (const s of plan.sessions) {
    if (pendingOnly && s.completed) continue
    const label = `Dòng ${s.start}–${s.end}`
    lines.push(
      'BEGIN:VEVENT',
      `UID:${plan.id}-${s.start}@lich-doc-kieu`,
      `DTSTAMP:${timestamp}`,
      `DTSTART;VALUE=DATE:${s.date.replace(/-/g, '')}`,
      `DTEND;VALUE=DATE:${shiftDay(s.date, 1).replace(/-/g, '')}`,
      `SUMMARY:${calendarText(plan.title + ' · ' + label)}`,
      `DESCRIPTION:${calendarText('Nguyễn Du, Truyện Kiều (bản văn trong ứng dụng) · ' + label)}`,
      `URL:${new URL('/reading-room?from=' + s.start + '&to=' + s.end, origin).href}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    )
  }
  return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n'
}
export function agendaText(plan: Plan) {
  return [
    plan.title,
    'Nguyễn Du, Truyện Kiều (bản văn trong ứng dụng)',
    '',
    ...[...plan.sessions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(
        s =>
          `${s.date} · Dòng ${s.start}–${s.end} · Đã đọc ${doneLines(s)}/${rangeLength(s.start, s.end)} dòng`
      ),
  ].join('\n')
}
