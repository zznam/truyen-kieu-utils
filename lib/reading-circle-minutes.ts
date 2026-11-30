import { excerpt } from './reading-room'
import { roleNames, tally, type Circle, type CircleStop, type StopInput } from './reading-circle'

export function discussionPrompt(stop: StopInput) {
  if (stop.custom.trim()) return stop.custom.trim()
  const lines = excerpt(stop)
  if (!lines.length) return ''
  const opening = lines[0].text
  if (stop.lens === 'image')
    return `Khi nghe “${opening}”, bạn hình dung cảnh nào? Hãy chỉ ra chữ gợi nên hình ảnh đó.`
  if (stop.lens === 'sound')
    return `Hãy đọc “${opening}” với hai cách ngắt nhịp. Cách nào thể hiện sắc thái đoạn thơ rõ hơn?`
  return `Giọng thơ thay đổi ra sao khi đọc đến “${lines.at(-1)!.text}”? Hãy dẫn một chữ làm căn cứ.`
}
export function sourceLabel(stop: Pick<CircleStop, 'start' | 'end'>) {
  return stop.start === stop.end ? `Dòng ${stop.start}` : `Dòng ${stop.start}–${stop.end}`
}
export function circleMinutes(circle: Circle, privateDebrief: boolean) {
  const parts = [
    circle.title,
    privateDebrief ? 'Sổ điều phối riêng' : 'Biên bản chung',
    'Nguyễn Du, Truyện Kiều (bản văn trong ứng dụng)',
  ]
  for (const [i, item] of circle.stops.entries()) {
    if (!item.rounds.length) continue
    parts.push(
      '',
      `Chặng ${i + 1} · ${sourceLabel(item)}`,
      ...excerpt(item).map(line => line.text),
      discussionPrompt(item)
    )
    if (item.outcome) parts.push(`Ý chung: ${item.outcome}`)
    if (privateDebrief && item.note) parts.push(`Ghi chú riêng: ${item.note}`)
  }
  if (circle.topics.length)
    parts.push(
      '',
      'Câu hỏi hẹn lại',
      ...circle.topics.map(t => {
        const item = circle.stops.find(s => s.id === t.stopId)!
        return `[${t.resolved ? 'Đã bàn' : 'Còn mở'}] ${sourceLabel(item)} · ${t.text}`
      })
    )
  if (privateDebrief) {
    parts.push('', 'Lượt tham gia')
    for (const person of circle.members) {
      const turns = tally(circle, person.name)
      parts.push(
        `${person.name} · ${person.role ? roleNames[person.role] : 'Thành viên'} · ${turns.spoke} lượt nói, ${turns.passed} lượt nhường`
      )
    }
  }
  return parts.join('\n')
}
