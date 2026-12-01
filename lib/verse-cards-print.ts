import { cardFace, cardSheet, type CardSettings, type VerseCard } from './verse-cards'
import { escapeEditionText } from './ebook-publication'

function printableFace(card: VerseCard | null, settings: CardSettings, back: boolean) {
  if (!card) return '<div class="blank" aria-hidden="true"></div>'
  const face = cardFace(card, settings.exercise, back)
  return (
    '<article data-card="' +
    card.number +
    '"><small>Thẻ ' +
    card.number +
    ' · Nguyễn Du, Truyện Kiều</small><h2>' +
    escapeEditionText(face.label) +
    '</h2>' +
    face.text.map(text => '<p>' + escapeEditionText(text) + '</p>').join('') +
    (face.ruled ? '<div class="writing"></div>' : '') +
    '</article>'
  )
}

export function verseCardHtml(
  title: string,
  cards: VerseCard[],
  settings: CardSettings,
  singleSheet?: number
) {
  const count = Math.ceil(cards.length / settings.perSheet)
  const sheets: string[] = []
  const faces = settings.sides === 'both' ? [false, true] : [settings.sides === 'back']
  for (let sheet = 0; sheet < count; sheet++) {
    if (singleSheet !== undefined && singleSheet !== sheet) continue
    for (const back of faces) {
      const label = 'Tờ ' + (sheet + 1) + ' · ' + (back ? 'Mặt sau' : 'Mặt trước')
      const slots = cardSheet(cards, sheet, settings, back)
      sheets.push(
        '<section aria-label="' +
          label +
          '"><header>' +
          label +
          '</header><div class="grid">' +
          slots.map(card => printableFace(card, settings, back)).join('') +
          '</div></section>'
      )
    }
  }
  const dims = settings.paper === 'A4' ? ['210mm', '297mm'] : ['8.5in', '11in']
  const css = `
    @page {size: ${settings.paper} portrait; margin: 0}
    * {box-sizing: border-box}
    body {margin: 0; background: #eee; color: #222; font: 12pt Georgia, serif}
    aside {max-width: 48rem; margin: 1rem auto; padding: 1rem}
    section {position: relative; width: ${dims[0]}; height: ${dims[1]}; background: white; margin: 1rem auto}
    header {position: absolute; top: 5mm; left: 12mm; font: 9pt sans-serif}
    .grid {position: absolute; inset: 12mm; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); grid-template-rows: repeat(${settings.perSheet / 2},minmax(0,1fr))}
    article,.blank {border: .2mm dashed #888}
    article {padding: 4mm; display: flex; flex-direction: column; justify-content: center; overflow-wrap: anywhere}
    small {font: 8pt sans-serif} h2 {font: bold 10pt sans-serif; margin: 2mm 0}
    p {margin: .5mm 0; line-height: 1.4}
    .writing {height: 16mm; margin-top: 2mm; border-block: .2mm solid #888}
    @media print {body {background: white} aside {display: none} section {margin: 0; break-inside: avoid; break-after: page} section:last-child {break-after: auto}}
  `
  const safeTitle = escapeEditionText(title)
  const edge = settings.flip === 'long' ? 'cạnh dài' : 'cạnh ngắn'
  const directions =
    'Chọn giấy ' +
    settings.paper +
    ', tỷ lệ 100%, tắt đầu và chân trang. Lật theo ' +
    edge +
    '. Cắt dọc theo nét đứt.'
  return (
    '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    safeTitle +
    ' · Thẻ thơ</title><style>' +
    css +
    '</style><body><aside><h1>' +
    safeTitle +
    '</h1><p>' +
    directions +
    '</p></aside>' +
    sheets.join('') +
    '</body></html>'
  )
}
