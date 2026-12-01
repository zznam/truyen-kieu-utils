import { excerpt } from './reading-room'
import type { TranslationProject } from './translation'

export function editionRows(project: TranslationProject, approvedOnly: boolean) {
  const lines = excerpt(project)
  return project.segments.flatMap((segment, index) => {
    const target = segment[segment.chosen].trim()
    if (!target || (approvedOnly && !segment.approved)) return []
    return [{ line: segment.line, source: lines[index].text, target }]
  })
}

export function translatorCredit(project: TranslationProject) {
  return `Bản dịch ${project.language} · ${project.translator.trim() || 'Người dịch chưa ghi tên'}`
}
export const sourceCredit = 'Nguyễn Du, Truyện Kiều · số dòng theo bản văn trong ứng dụng'

export function editionText(project: TranslationProject, approvedOnly: boolean, parallel: boolean) {
  const rows = editionRows(project, approvedOnly)
  return [
    project.name,
    sourceCredit,
    translatorCredit(project),
    '',
    ...rows.map(row =>
      parallel ? `[${row.line}] ${row.source}\n${row.target}` : `[${row.line}] ${row.target}`
    ),
  ].join('\n')
}

function xml(value: string) {
  return Array.from(value)
    .filter(char => {
      const point = char.codePointAt(0)!
      return (
        point === 9 ||
        point === 10 ||
        point === 13 ||
        (point >= 32 && point <= 0xd7ff) ||
        (point >= 0xe000 && point <= 0xfffd) ||
        point >= 0x10000
      )
    })
    .join('')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
export function translationMemory(project: TranslationProject, approvedOnly: boolean) {
  const rows = editionRows(project, approvedOnly)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<tmx version="1.4">',
    '<header creationtool="Kieu" creationtoolversion="1" segtype="block" o-tmf="Kieu" adminlang="vi" srclang="vi" datatype="plaintext">',
    `<prop type="x-source">${xml(sourceCredit)}</prop>`,
    `<prop type="x-project">${xml(project.name)}</prop>`,
    `<prop type="x-translator">${xml(translatorCredit(project))}</prop>`,
    '</header><body>',
    ...rows.map(
      row =>
        `<tu tuid="kieu-${row.line}"><tuv xml:lang="vi"><seg>${xml(row.source)}</seg></tuv><tuv xml:lang="${xml(project.language)}"><seg>${xml(row.target)}</seg></tuv></tu>`
    ),
    '</body></tmx>',
  ].join('\n')
}
