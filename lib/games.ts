import { randomFrom, shuffle } from './seeded'
import { couplets, versePositions, verses, words, type Verse } from './kieu'

export { localDateKey } from './local-day'

export const gameModes = {
  missing: {
    title: 'Điền chữ còn thiếu',
    description: 'Một chữ bỏ ngỏ. Bạn có nhớ lời thơ?',
    label: 'NHỚ CHỮ',
    instruction: 'Chọn từ đúng để hoàn thành câu thơ.',
  },
  continuation: {
    title: 'Nối câu Kiều',
    description: 'Từ câu lục, tìm câu bát đi cùng.',
    label: 'NỐI VẦN',
    instruction: 'Chọn câu thơ tiếp theo trong bản văn.',
  },
  order: {
    title: 'Xếp lại lời thơ',
    description: 'Đưa bốn câu thơ về đúng thứ tự.',
    label: 'XẾP CÂU',
    instruction: 'Chọn từng câu theo thứ tự. Chọn câu đã xếp để gỡ.',
  },
} as const
export type GameMode = keyof typeof gameModes
export type ReviewItem = { mode: GameMode; verseId: number }
export type PlayMode = GameMode | 'daily'
export const ROUND_COUNT = 5
export const isPlayMode = (value: string): value is PlayMode =>
  value === 'daily' || Object.hasOwn(gameModes, value)
export type Question = {
  mode: GameMode
  prompt: string
  options: string[]
  answer: string[]
  passage: Verse[]
  hint: string
}

const orderedPassages = couplets.flatMap(pair => {
  const start = versePositions.get(pair[0].id)!
  const passage = verses.slice(start, start + 4)
  return passage.length === 4 &&
    words(passage[2].text).length === 6 &&
    words(passage[3].text).length === 8 &&
    new Set(passage.map(verse => verse.text)).size === 4
    ? [passage]
    : []
})
const vocabulary = [
  ...new Set(
    couplets.flatMap(pair => words(pair[0].text).map(word => word.toLocaleLowerCase('vi')))
  ),
]

export function createQuestions(mode: PlayMode, seed: string): Question[] {
  const random = randomFrom(`kieu-games-v1:${mode}:${seed}`)
  const pairs = shuffle(couplets, random).slice(0, ROUND_COUNT)
  const pairIds = new Set(pairs.map(pair => pair[0].id))
  const passages = shuffle(
    orderedPassages.filter(passage => !pairIds.has(passage[0].id)),
    random
  ).slice(0, ROUND_COUNT)
  return pairs.map((pair, index) => {
    const kind =
      mode === 'daily' ? (['missing', 'continuation', 'order'] as const)[index % 3] : mode
    return makeQuestion(kind, kind === 'order' ? passages[index] : pair, random)
  })
}
function makeQuestion(kind: GameMode, source: Verse[], random: () => number): Question {
  if (kind === 'order') {
    const passage = source
    const answer = passage.map(verse => verse.text)
    const options = shuffle(answer, random)
    if (options.every((text, i) => text === answer[i])) options.push(options.shift()!)
    return {
      mode: kind,
      prompt: 'Bốn câu thơ, một mạch kể.',
      options,
      answer,
      passage,
      hint: `Câu mở đầu: “${answer[0]}”`,
    }
  }
  if (kind === 'continuation') {
    const answer = source[1].text
    const alternatives = [...new Set(couplets.map(item => item[1].text))].filter(
      text => text !== answer
    )
    return {
      mode: kind,
      prompt: source[0].text,
      options: shuffle([answer, ...shuffle(alternatives, random).slice(0, 3)], random),
      answer: [answer],
      passage: source,
      hint: `Câu tiếp bắt đầu bằng “${words(answer).slice(0, 2).join(' ')}”.`,
    }
  }
  const matches = [...source[0].text.matchAll(/[\p{L}]+/gu)]
  const missing = matches[matches.length - 1]
  const answer = missing[0]
  return {
    mode: kind,
    prompt:
      `${source[0].text.slice(0, missing.index)}_____` +
      source[0].text.slice(missing.index! + missing[0].length),
    options: shuffle(
      [
        answer,
        ...shuffle(
          vocabulary.filter(word => word !== answer.toLocaleLowerCase('vi')),
          random
        ).slice(0, 3),
      ],
      random
    ),
    answer: [answer],
    passage: source,
    hint: `Từ cần tìm bắt đầu bằng “${answer[0]}”. Câu tiếp: “${source[1].text}”`,
  }
}
const orderedById = new Map(orderedPassages.map(passage => [passage[0].id, passage]))
const coupletsById = new Map(couplets.map(pair => [pair[0].id, pair]))

// Validating the notebook should not generate and shuffle distractors for
// every stored question. Build them only when a reader starts a review.
export function reviewSource(item: ReviewItem) {
  if (!Object.hasOwn(gameModes, item.mode)) return undefined
  return (item.mode === 'order' ? orderedById : coupletsById).get(item.verseId)
}

export function createReviewQuestion(item: ReviewItem): Question | null {
  const source = reviewSource(item)
  if (!source) return null
  return makeQuestion(item.mode, source, randomFrom(`review:${item.mode}:${item.verseId}`))
}
export function isCorrect(question: Question, selection: string[]) {
  return (
    selection.length === question.answer.length &&
    selection.every((text, i) => text === question.answer[i])
  )
}
export const answerPoints = (correct: boolean, hinted: boolean) => (correct ? (hinted ? 5 : 10) : 0)
