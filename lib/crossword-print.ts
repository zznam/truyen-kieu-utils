import { escapeEditionText as escape } from './ebook-publication'
import { cellKey, cellsFor, numbered, wordsFor } from './crossword-grid'
import { clueLabel, type Lesson } from './crossword'
import { anchoredText } from './marginalia'
export function printCrossword(lesson: Lesson, answers: boolean) {
  const entries = numbered(lesson.entries),
    cells = cellsFor(lesson.entries),
    points = [...cells.values()]
  const numbers = new Map(
    entries.map(({ number, word }) => [cellKey(word.place!.row, word.place!.col), number])
  )
  const rows = points.map(c => c.row),
    cols = points.map(c => c.col),
    grid = []
  for (let r = Math.min(...rows); r <= Math.max(...rows); r++) {
    const row = []
    for (let c = Math.min(...cols); c <= Math.max(...cols); c++) {
      const k = cellKey(r, c),
        cell = cells.get(k)
      row.push(
        cell
          ? '<td><small>' +
              (numbers.get(k) ?? '') +
              '</small>' +
              (answers ? escape(cell.text) : '') +
              '</td>'
          : '<td class="void"></td>'
      )
    }
    grid.push('<tr>' + row.join('') + '</tr>')
  }
  const clues = entries.map(
    ({ number, word }) =>
      '<li><b>' +
      clueLabel(number, word) +
      '</b> · ' +
      escape(word.clue) +
      ' · ' +
      wordsFor(word).length +
      ' tiếng · dòng ' +
      word.line +
      (answers
        ? '<br/>Đáp án · ' +
          escape(anchoredText(word)) +
          ' (tiếng ' +
          (word.first + 1) +
          '–' +
          (word.last + 1) +
          ')'
        : '') +
      '</li>'
  )
  const title = escape(lesson.title),
    caption = answers ? 'Đáp án ô chữ' : 'Phiếu giải ô chữ'
  return (
    '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    title +
    ' · ' +
    caption +
    '</title><style>@page{margin:15mm}*{box-sizing:border-box}body{font:12pt/1.5 Georgia,serif;max-width:50rem;margin:auto;padding:.6rem;color:#171717}table{border-collapse:collapse;table-layout:fixed;width:100%;break-inside:avoid}td{height:2.7rem;vertical-align:bottom;text-align:center;border:1px solid #333;position:relative;overflow-wrap:anywhere;font-size:10pt}.void{border:0}small{position:absolute;top:0;left:2px;font:8pt sans-serif}li{margin:.5em 0;break-inside:avoid}@media print{body{padding:0}}</style><body><h1>' +
    title +
    '</h1><h2>' +
    caption +
    '</h2><p>Nguyễn Du · Truyện Kiều · số dòng theo bản văn trong ứng dụng. Mỗi ô điền một tiếng có đủ dấu.</p><table aria-label="' +
    caption +
    '">' +
    grid.join('') +
    '</table><ul>' +
    clues.join('') +
    '</ul></body></html>'
  )
}
