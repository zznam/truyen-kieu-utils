import { citeRange } from './essay'
import { excerpt } from './reading-room'
import { approaches, type Adaptation, type Beat, type Scene } from './adaptation'

export const sceneName = (scene: Scene) => scene.title.trim() || 'Cảnh chưa đặt tên'
export function roleName(p: Adaptation, id: string | null) {
  const index = p.cast.findIndex(r => r.id === id)
  if (index < 0) return 'Chưa phân vai'
  const name = p.cast[index].name.trim()
  if (!name) return 'Vai ' + (index + 1) + ' (chưa đặt tên)'
  const repeated = p.cast.some(
    (other, i) =>
      i !== index && name.localeCompare(other.name.trim(), 'vi', { sensitivity: 'accent' }) === 0
  )
  return repeated ? name + ' (vai ' + (index + 1) + ')' : name
}
const titleOf = (p: Adaptation) => p.title.trim() || 'Kịch bản chưa đặt tên'
export type Issue = { text: string; scene?: string; beat?: string }
export function dramaturgy(p: Adaptation) {
  const issues: Issue[] = []
  const speakers = new Set<string>()
  for (const s of p.scenes) {
    if (!s.beats.length) issues.push({ text: 'Cảnh chưa có lớp diễn', scene: s.id })
    if (!s.conflict.trim()) issues.push({ text: 'Chưa ghi xung đột của cảnh', scene: s.id })
    for (const b of s.beats) {
      if (!b.direction.trim() && !b.dialogue.trim() && !b.quote)
        issues.push({ text: 'Lớp diễn chưa có nội dung lên sân khấu', scene: s.id, beat: b.id })
      if ((b.dialogue.trim() || b.quote) && !b.role)
        issues.push({ text: 'Lời thoại chưa có vai', scene: s.id, beat: b.id })
      if (b.role && (b.dialogue.trim() || b.quote)) speakers.add(b.role)
      if (b.approach !== 'retain' && !b.reasoning.trim())
        issues.push({ text: 'Chưa giải thích lựa chọn chuyển thể', scene: s.id, beat: b.id })
    }
  }
  for (const r of p.cast) {
    const label = roleName(p, r.id)
    if (!r.name.trim()) issues.push({ text: 'Cần đặt tên nhân vật: ' + label })
    if (!speakers.has(r.id)) issues.push({ text: 'Vai chưa có lời: ' + label })
  }
  return issues
}
export function sourceCoverage(p: Adaptation) {
  const counts = new Map<number, number>()
  for (const s of p.scenes)
    for (const b of s.beats) counts.set(b.line, (counts.get(b.line) ?? 0) + 1)
  return excerpt(p).map(v => ({ ...v, count: counts.get(v.id) ?? 0 }))
}
export function adaptationLog(p: Adaptation) {
  return p.scenes.flatMap((s, i) =>
    s.beats.flatMap((b, j) =>
      b.reasoning.trim() || b.approach !== 'retain'
        ? [
            {
              scene: s.id,
              beat: b.id,
              sceneNumber: i + 1,
              beatNumber: j + 1,
              line: b.line,
              approach: approaches[b.approach],
              reason: b.reasoning,
            },
          ]
        : []
    )
  )
}
function credit(p: Adaptation) {
  return [
    titleOf(p),
    'Lời thoại mới và chỉ dẫn sân khấu: ' + (p.author.trim() || 'Người chuyển thể'),
    'Dựa theo Nguyễn Du, Truyện Kiều (' + citeRange(p) + ', bản văn trong ứng dụng).',
  ]
}
function spoken(p: Adaptation, b: Beat, lines: Map<number, string>) {
  const speech: string[] = []
  if (b.quote)
    speech.push(
      roleName(p, b.role) + ' [nguyên tác, dòng ' + b.line + ']: “' + lines.get(b.line) + '”'
    )
  if (b.dialogue.trim()) speech.push(roleName(p, b.role) + ' — ' + b.dialogue.trim())
  return speech
}
export function scriptEdition(p: Adaptation) {
  const lines = new Map(excerpt(p).map(v => [v.id, v.text]))
  const output = credit(p)
  p.scenes.forEach((s, i) => {
    output.push('', 'Cảnh ' + (i + 1) + ' · ' + sceneName(s))
    if (s.setting.trim()) output.push('Không gian: ' + s.setting.trim())
    for (const b of s.beats) {
      if (b.direction.trim()) output.push('[' + b.direction.trim() + ']')
      output.push(...spoken(p, b, lines))
    }
  })
  return output.join('\n')
}
export function actorSheet(p: Adaptation, role: string) {
  const lines = new Map(excerpt(p).map(v => [v.id, v.text]))
  const output = [...credit(p), 'Phiếu vai · ' + roleName(p, role)]
  let turns = 0
  p.scenes.forEach((s, i) => {
    let cue = ''
    let entered = false
    s.beats.forEach(b => {
      const speech = spoken(p, b, lines)
      if (b.role === role && speech.length) {
        if (!entered) {
          output.push('', 'Cảnh ' + (i + 1) + ' · ' + sceneName(s))
          entered = true
        }
        output.push(cue ? 'Tín hiệu trước: ' + cue : 'Tín hiệu: mở cảnh')
        if (b.direction.trim()) output.push('[' + b.direction.trim() + ']')
        output.push(...speech)
        turns++
      }
      if (speech.length) cue = speech.at(-1)!
      else if (b.direction.trim()) cue = '[' + b.direction.trim() + ']'
    })
  })
  if (!turns) output.push('Vai chưa có lời trong kịch bản.')
  return output.join('\n')
}
