import { normalize, topicPassages, verses, words, type Verse } from './kieu'
import { randomFrom, shuffle } from './seeded'

export const activityNames = {
  cloze: 'Điền tiếng khuyết',
  continuation: 'Nhớ câu bát',
  order: 'Xếp lại câu lục',
  accents: 'Khôi phục dấu thanh',
  rhyme: 'Tìm tiếng gieo vần',
  rhythm: 'Ngắt nhịp và đọc diễn cảm',
  paraphrase: 'Diễn nghĩa',
  evidence: 'Lập luận từ dẫn chứng',
  diction: 'Thử thay một tiếng',
  respond: 'Viết tiếp một câu lục',
} as const
export type Activity = keyof typeof activityNames
export type WorksheetRecipe = {
  title: string
  instruction: string
  seed: string
  count: number
  kinds: Activity[]
  topic: string
  range: [number, number]
  savedOnly: boolean
  keyword: string
  sourceOrder: boolean
}
export const firstLine = verses[0].id
export const lastLine = verses[verses.length - 1].id
export const defaultRecipe: WorksheetRecipe = {
  title: 'Phiếu đọc Truyện Kiều',
  instruction: '',
  seed: 'sen',
  count: 5,
  kinds: ['cloze', 'rhyme', 'paraphrase'],
  topic: 'all',
  range: [firstLine, lastLine],
  savedOnly: false,
  keyword: '',
  sourceOrder: false,
}
export type WorksheetQuestion = {
  id: string
  name: string
  task: string
  stimulus: string
  answer: string
  open: boolean
  source: Verse[]
}
export type Worksheet = {
  title: string
  instruction: string
  seed: string
  questions: WorksheetQuestion[]
}
type Exercise = Pick<WorksheetQuestion, 'task' | 'stimulus' | 'answer' | 'open'>
function exercise(task: string, stimulus: string, answer: string, open = false): Exercise {
  return { task, stimulus, answer, open }
}

export function eligiblePairs(recipe: WorksheetRecipe, bookmarks: number[]) {
  const [start, end] = recipe.range
  const term = normalize(recipe.keyword.trim())
  const saved = new Set(bookmarks)
  return topicPassages(recipe.topic).filter(pair => {
    return (
      pair.every(line => line.id >= start && line.id <= end) &&
      (!recipe.savedOnly || pair.some(line => saved.has(line.id))) &&
      (!term || pair.some(line => normalize(line.text).includes(term)))
    )
  })
}

function makeExercise(kind: Activity, source: Verse[], random: () => number): Exercise {
  const [six, eight] = source.map(line => line.text)
  const passage = [six, eight].join('\n')
  const short = words(six.normalize('NFC'))
  const long = words(eight.normalize('NFC'))
  switch (kind) {
    case 'cloze': {
      const hidden = Math.floor(random() * long.length)
      let index = 0
      const missing = eight
        .normalize('NFC')
        .replace(/\p{L}+/gu, word => (index++ === hidden ? '______' : word))
      return exercise('Điền tiếng còn thiếu vào câu bát.', [six, missing].join('\n'), long[hidden])
    }
    case 'continuation':
      return exercise('Viết lại câu bát tiếp theo trong bản văn.', six, eight)
    case 'order': {
      const mixed = shuffle(short, random)
      if (mixed.join(' ') === short.join(' ')) mixed.push(mixed.shift()!)
      return exercise('Xếp các tiếng sau theo thứ tự của câu lục.', mixed.join(' · '), six)
    }
    case 'accents':
      return exercise(
        'Khôi phục dấu thanh của hai câu.',
        passage
          .normalize('NFD')
          .replace(/[\u0300\u0301\u0303\u0309\u0323]/gu, '')
          .normalize('NFC'),
        passage
      )
    case 'rhyme':
      return exercise(
        'Chép tiếng cuối câu lục và tiếng thứ sáu của câu bát để khảo sát vần.',
        passage,
        `${short[5]} · ${long[5]}`
      )
    case 'rhythm':
      return exercise(
        'Dùng dấu / để ngắt nhịp, rồi giải thích cách đọc một dòng em chọn.',
        passage,
        'Chấp nhận những cách ngắt khác nhau khi giữ đủ tiếng và giải thích được hiệu quả của một chỗ ngắt.',
        true
      )
    case 'paraphrase':
      return exercise(
        'Diễn đạt ý của cặp câu bằng một hoặc hai câu văn xuôi.',
        passage,
        'Đối chiếu ý chính với cả hai dòng. Chấp nhận cách dùng từ riêng khi giữ được quan hệ ý nghĩa của đoạn.',
        true
      )
    case 'evidence':
      return exercise(
        'Nêu một nhận xét về giọng thơ và trích một cụm từ làm căn cứ.',
        passage,
        'Cần có nhận xét, trích dẫn đúng bản văn và một lời giải thích nối dẫn chứng với nhận xét.',
        true
      )
    case 'diction': {
      const target = long[Math.floor(random() * long.length)]
      return exercise(
        `Thử thay tiếng “${target}” trong câu bát. Sắc thái hoặc âm điệu thay đổi thế nào?`,
        passage,
        `Đối chiếu tiếng được đề xuất với “${target}”. Ghi nhận một thay đổi cụ thể về nghĩa, sắc thái hoặc âm điệu.`,
        true
      )
    }
    case 'respond':
      return exercise(
        'Sáng tác một câu lục tiếp lời và gạch chân tiếng em dùng để nối vần.',
        passage,
        `Câu mới có sáu tiếng. Xem cách tiếng cuối câu mới nối vần với “${long[7]}” và cách câu mới tiếp ý đoạn thơ.`,
        true
      )
  }
}

export function generateWorksheet(recipe: WorksheetRecipe, pool: Verse[][]): Worksheet | null {
  const kinds = [...new Set(recipe.kinds)]
  if (
    !kinds.length ||
    !Number.isInteger(recipe.count) ||
    recipe.count < 1 ||
    recipe.count > 16 ||
    !pool.length
  )
    return null
  const seed = recipe.seed.trim() || defaultRecipe.seed
  const random = randomFrom('classroom:v1:' + seed)
  const pairs = shuffle(pool, random).slice(0, recipe.count)
  if (recipe.sourceOrder) pairs.sort((a, b) => a[0].id - b[0].id)
  return {
    title: recipe.title.trim() || defaultRecipe.title,
    instruction: recipe.instruction.trim(),
    seed,
    questions: pairs.map((source, index) => {
      const kind = kinds[index % kinds.length]
      return {
        id: String(source[0].id),
        name: activityNames[kind],
        source,
        ...makeExercise(kind, source, random),
      }
    }),
  }
}

export function sourceLabel(question: WorksheetQuestion) {
  return `Dòng ${question.source.map(line => line.id).join('–')}`
}
export const edition = 'Nguyễn Du, Truyện Kiều · Bản văn trong ứng dụng'
export function worksheetText(sheet: Worksheet, key: boolean, ruled: boolean) {
  const heading = key ? 'Hướng dẫn chấm' : 'Họ tên: ___________________  Lớp: __________'
  return [
    sheet.title,
    heading,
    sheet.instruction,
    ...sheet.questions.map((q, i) => {
      const parts = [`${i + 1}. ${q.name} · ${sourceLabel(q)}`, q.task, q.stimulus]
      if (key) parts.push(`${q.open ? 'Tiêu chí' : 'Đáp án'}: ${q.answer}`)
      else if (ruled)
        parts.push(
          q.open
            ? '________________________________\n________________________________'
            : '________________________________'
        )
      return parts.join('\n')
    }),
    edition,
    `Mã đề: ${sheet.seed}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function reorderQuestion(sheet: Worksheet, index: number, offset: -1 | 1): Worksheet {
  const next = index + offset
  if (!sheet.questions[index] || !sheet.questions[next]) return sheet
  const questions = [...sheet.questions]
  ;[questions[index], questions[next]] = [questions[next], questions[index]]
  return { ...sheet, questions }
}
