import { lineIndex, type Chapter, type Ebook, type EditionStyle } from './ebook'
import { storedArchive } from './epub-zip'

const credit = 'Nguyễn Du · Truyện Kiều · số dòng theo bản văn trong ứng dụng.'
export function escapeEditionText(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
const chapterFile = (i: number) => 'chapter-' + (i + 1) + '.xhtml'
function styles(style: EditionStyle) {
  return (
    'body{font-family:serif;line-height:1.65;margin:1em auto;max-width:46em;padding:0 1em;overflow-wrap:break-word}' +
    (style.large ? 'body{font-size:1.35em;line-height:1.85}' : '') +
    'h1,h2{line-height:1.3}.verse{margin:0.25em 0}.lineno{font-size:0.75em;margin-inline-end:.7em}.preface{white-space:pre-wrap}section{margin-bottom:2em}'
  )
}
function chapterBody(chapter: Chapter, options: EditionStyle) {
  return (
    '<h2>' +
    escapeEditionText(chapter.title) +
    '</h2>' +
    chapter.lines
      .map(
        v =>
          '<p class="verse" id="line-' +
          v.id +
          '">' +
          (options.numbers ? '<span class="lineno">' + v.id + '</span> ' : '') +
          escapeEditionText(v.text) +
          '</p>'
      )
      .join('\n')
  )
}
function front(book: Ebook) {
  return (
    '<h1>' +
    escapeEditionText(book.title) +
    '</h1><p>' +
    credit +
    '</p><p>' +
    book.chapters.length +
    ' phần · ' +
    book.lineCount +
    ' dòng</p>' +
    (book.preface.trim()
      ? '<h2>Lời tựa</h2><p class="preface">' + escapeEditionText(book.preface) + '</p>'
      : '')
  )
}
function toc(book: Ebook, single: boolean, withIndex: boolean) {
  const items = book.chapters.map(
    (c, i) =>
      '<li><a href="' +
      (single ? '#chapter-' + (i + 1) : chapterFile(i)) +
      '">' +
      escapeEditionText(c.title) +
      '</a></li>'
  )
  if (withIndex)
    items.push(
      '<li><a href="' + (single ? '#line-index' : 'index.xhtml') + '">Mục tra số dòng</a></li>'
    )
  return '<h2>Mục lục</h2><ol>' + items.join('') + '</ol>'
}
function indexBody(book: Ebook, single: boolean) {
  return (
    '<h2>Mục tra số dòng</h2><ul>' +
    lineIndex(book)
      .map(
        ({ id, part }) =>
          '<li><a href="' +
          (single ? '' : chapterFile(part)) +
          '#line-' +
          id +
          '">Dòng ' +
          id +
          '</a></li>'
      )
      .join('') +
    '</ul>'
  )
}
function xhtml(title: string, content: string) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="vi" xml:lang="vi"><head><title>' +
    escapeEditionText(title) +
    '</title><link rel="stylesheet" href="style.css" type="text/css"/></head><body>' +
    content +
    '</body></html>'
  )
}
export function offlineHtml(book: Ebook, style: EditionStyle) {
  return (
    '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escapeEditionText(book.title) +
    '</title><style>' +
    styles(style) +
    '</style></head><body><header>' +
    front(book) +
    '</header><nav>' +
    toc(book, true, style.index) +
    '</nav><main>' +
    book.chapters
      .map(
        (c, i) => '<section id="chapter-' + (i + 1) + '">' + chapterBody(c, style) + '</section>'
      )
      .join('\n') +
    (style.index ? '<section id="line-index">' + indexBody(book, true) + '</section>' : '') +
    '</main></body></html>'
  )
}
export function ebookFiles(book: Ebook, style: EditionStyle, uuid: string, modified: Date) {
  const pages = [
    { id: 'front', file: 'front.xhtml', text: xhtml(book.title, front(book)) },
    {
      id: 'toc',
      file: 'nav.xhtml',
      text: xhtml('Mục lục', '<nav epub:type="toc">' + toc(book, false, style.index) + '</nav>'),
    },
    ...book.chapters.map((c, i) => ({
      id: 'c' + (i + 1),
      file: chapterFile(i),
      text: xhtml(c.title, chapterBody(c, style)),
    })),
  ]
  if (style.index)
    pages.push({
      id: 'index',
      file: 'index.xhtml',
      text: xhtml('Mục tra số dòng', indexBody(book, false)),
    })
  const manifest = pages
    .map(
      p =>
        '<item id="' +
        p.id +
        '" href="' +
        p.file +
        '" media-type="application/xhtml+xml"' +
        (p.id === 'toc' ? ' properties="nav"' : '') +
        '/>'
    )
    .join('')
  const spine = pages.map(p => '<itemref idref="' + p.id + '"/>').join('')
  const modifiedTime = modified.toISOString().replace(/\.\d{3}Z$/, 'Z')
  return [
    { name: 'mimetype', text: 'application/epub+zip' },
    {
      name: 'META-INF/container.xml',
      text: '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    },
    {
      name: 'EPUB/book.opf',
      text:
        '<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="vi"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:' +
        escapeEditionText(uuid) +
        '</dc:identifier><dc:title>' +
        escapeEditionText(book.title) +
        '</dc:title><dc:language>vi</dc:language><dc:creator>Nguyễn Du</dc:creator><meta property="dcterms:modified">' +
        modifiedTime +
        '</meta></metadata><manifest><item id="css" href="style.css" media-type="text/css"/>' +
        manifest +
        '</manifest><spine>' +
        spine +
        '</spine></package>',
    },
    { name: 'EPUB/style.css', text: styles(style) },
    ...pages.map(p => ({ name: 'EPUB/' + p.file, text: p.text })),
  ]
}
export function createEpub(book: Ebook, style: EditionStyle, uuid: string, modified: Date) {
  return storedArchive(ebookFiles(book, style, uuid, modified))
}
