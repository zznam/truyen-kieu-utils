import { randomFrom, shuffle } from './seeded'
import { byId, outgoing, scans, tones, type Scan } from './prosody'

export type Drill = 'tone' | 'family' | 'rhyme'
export type Question = {
  id: number
  prompt: string
  context: string
  options: string[]
  answer: string
  reason: string
}

export function buildDrill(lines: Scan[], kind: Drill, seed: string): Question[] {
  const random = randomFrom(seed)
  const questions: Question[] = []
  for (const line of shuffle(lines, random)) {
    const index = byId.get(line.id)!
    if (kind === 'rhyme') {
      const link = outgoing[index]
      if (!link) continue
      const next = scans[index + 1]
      const answer = link.right.word.toLocaleLowerCase('vi')
      const alternatives = [
        ...new Set(next.sounds.map(s => s.word.toLocaleLowerCase('vi'))),
      ].filter(word => word !== answer)
      if (!alternatives.length) continue
      questions.push({
        id: next.id,
        context: line.text + '\n' + next.text,
        prompt: `Tiếng nào ở dòng ${next.id} đối chiếu vần với “${link.left.word}” ở dòng ${line.id}?`,
        options: shuffle([answer, ...shuffle(alternatives, random).slice(0, 3)], random),
        answer,
        reason: `Đối chiếu tiếng ${link.left.position} với tiếng 6: ${link.left.word} / ${link.right.word}. Hai đuôi chữ ${link.matches ? 'trùng' : 'khác'} nhau.`,
      })
    } else {
      if (!line.sounds.length) continue
      const sound = line.sounds[Math.floor(random() * line.sounds.length)]
      const named = kind === 'tone'
      questions.push({
        id: line.id,
        context: line.text,
        prompt: `Tiếng ${sound.position} “${sound.word}” ${named ? 'mang thanh nào' : 'thuộc nhóm nào'}?`,
        options: named ? [...tones] : ['bằng', 'trắc'],
        answer: named ? sound.tone : sound.family,
        reason: `“${sound.word}” mang thanh ${sound.tone}, thuộc nhóm ${sound.family}.`,
      })
    }
    if (questions.length === 5) break
  }
  return questions
}
