import { escapeEditionText } from './ebook-publication'
import {
  comparisonSource,
  dossierTitle,
  evidenceRoles,
  findingStates,
  type ComparisonDossier,
  type ComparisonSource,
} from './explanation-comparison'

export const UNALIGNED_LABEL = 'Chưa có dòng trùng duy nhất trong bản ứng dụng.'

export function sourceQuotation(source: ComparisonSource) {
  return [source.quote, source.text, source.unaligned ? UNALIGNED_LABEL : '', source.credit]
    .filter(Boolean)
    .join('\n')
}

function reportSections(dossier: ComparisonDossier, includeFindings: boolean) {
  const entries = dossier.evidence.flatMap(item => {
    const source = comparisonSource(item.source)
    return source ? [{ source, role: item.role }] : []
  })
  const references = new Map(entries.map(({ source }, index) => [source.id, index + 1]))
  const findings = includeFindings
    ? dossier.findings.flatMap(item => {
        if (!item.text.trim()) return []
        const cites = item.sources.map(source => `[${references.get(source)}]`).join(' ')
        return [`${findingStates[item.state]} · ${item.text.trim()}${cites ? ` ${cites}` : ''}`]
      })
    : []
  return {
    title: dossierTitle(dossier),
    range: `Nguyễn Du, Truyện Kiều · dòng ${dossier.range.start}–${dossier.range.end} · bản văn trong ứng dụng`,
    findings,
    evidence: entries.map(({ source, role }, index) => ({
      title: `[${index + 1}] ${source.title} · ${evidenceRoles[role]}`,
      quotation: sourceQuotation(source),
    })),
  }
}

export function comparisonReport(dossier: ComparisonDossier, includeFindings: boolean) {
  const { title, range, findings, evidence } = reportSections(dossier, includeFindings)
  return [
    title,
    range,
    ...(findings.length ? ['Nhận định', ...findings] : []),
    'Dẫn chứng',
    ...evidence.map(item => `${item.title}\n${item.quotation}`),
  ].join('\n\n')
}

export function printableComparison(dossier: ComparisonDossier, includeFindings: boolean) {
  const report = reportSections(dossier, includeFindings)
  const escape = escapeEditionText
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(report.title)}</title>
<style>
@page { margin: 18mm }
body { margin: 2rem auto; padding: 0 1rem; max-width: 48rem; color: #251e18; font: 1rem/1.55 Georgia, serif; overflow-wrap: anywhere }
article { border-block-start: 1px solid #aaa; margin-block: 1.25rem }
h2, h3 { break-after: avoid }
p, li { white-space: pre-wrap }
@media print { body { margin: 0; padding: 0; max-width: none } }
</style>
</head>
<body>
<header><h1>${escape(report.title)}</h1><p>${escape(report.range)}</p></header>
${
  report.findings.length
    ? `<section><h2>Nhận định</h2><ol>${report.findings.map(item => `<li>${escape(item)}</li>`).join('')}</ol></section>`
    : ''
}
<section><h2>Dẫn chứng</h2>
${report.evidence.map(item => `<article><h3>${escape(item.title)}</h3><p>${escape(item.quotation)}</p></article>`).join('')}
</section>
</body></html>`
}
