import { anthologyPassage, type Anthology } from './anthologies'
import { verses, type Verse } from './kieu'
import type { ReadingRange } from './reading-room'

export type EbookSource =
  | { kind: 'complete' }
  | { kind: 'range'; range: ReadingRange }
  | { kind: 'saved'; ids: number[] }
  | { kind: 'anthology'; book: Anthology | undefined; highlights: boolean; editorial: boolean }
export type EditionStyle = { numbers: boolean; large: boolean; index: boolean }
export type Chapter = { title: string; lines: Verse[] }
export type Ebook = { title: string; preface: string; chapters: Chapter[]; lineCount: number }
const indices = new Map(verses.map((v, i) => [v.id, i]))

function publicationText(text: string) {
  // A restored anthology can contain control characters or an unpaired surrogate.
  return Array.from(text)
    .filter(char => {
      const n = char.codePointAt(0)!
      return (
        n === 9 ||
        n === 10 ||
        n === 13 ||
        (n >= 32 && n <= 0xd7ff) ||
        (n >= 0xe000 && n <= 0xfffd) ||
        n >= 0x10000
      )
    })
    .join('')
}

function reference(lines: Verse[]) {
  const first = lines[0].id
  const last = lines[lines.length - 1].id
  return first === last ? 'Dòng ' + first : 'Dòng ' + first + '–' + last
}

function splitChapters(lines: Verse[], size: number, scattered: boolean) {
  const chapters: Chapter[] = []
  let start = 0
  for (let i = 1; i <= lines.length; i++) {
    if (
      i < lines.length &&
      (i - start < size ||
        anthologyPassage(lines[i - 1].id)[0].id === anthologyPassage(lines[i].id)[0].id)
    )
      continue
    const section = lines.slice(start, i)
    chapters.push({
      title: scattered ? 'Dấu trang · phần ' + (chapters.length + 1) : reference(section),
      lines: section,
    })
    start = i
  }
  return chapters
}

export function prepareEbook(source: EbookSource, title: string, size: 20 | 40 | 80): Ebook {
  let chapters: Chapter[] = []
  let preface = ''
  if (source.kind === 'anthology') {
    if (source.book) {
      const entries = source.book.entries.filter(entry => !source.highlights || entry.starred)
      chapters = entries.map(entry => {
        const lines = anthologyPassage(entry.source)
        return {
          title: (source.editorial && publicationText(entry.title).trim()) || reference(lines),
          lines,
        }
      })
      if (source.editorial) preface = publicationText(source.book.preface)
    }
  } else {
    let lines: Verse[] = []
    if (source.kind === 'complete') lines = verses
    if (source.kind === 'range') {
      const first = indices.get(source.range.start)
      const last = indices.get(source.range.end)
      if (first !== undefined && last !== undefined && first <= last)
        lines = verses.slice(first, last + 1)
    }
    if (source.kind === 'saved') {
      const wanted = new Set(source.ids.flatMap(id => anthologyPassage(id).map(v => v.id)))
      lines = verses.filter(line => wanted.has(line.id))
    }
    chapters = splitChapters(lines, size, source.kind === 'saved')
  }
  return {
    title: publicationText(title).trim() || 'Truyện Kiều',
    preface,
    chapters,
    lineCount: chapters.reduce((n, c) => n + c.lines.length, 0),
  }
}

export function lineIndex(book: Ebook) {
  // Mark each chapter boundary and every twentieth line within a chapter.
  return book.chapters
    .flatMap((chapter, part) =>
      chapter.lines.flatMap((line, i) =>
        i === 0 || (i + 1) % 20 === 0 || i === chapter.lines.length - 1
          ? [{ id: line.id, part }]
          : []
      )
    )
    .sort((a, b) => a.id - b.id)
}
