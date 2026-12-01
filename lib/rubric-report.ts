import { passageText } from './kieu'
import { excerpt } from './reading-room'
import {
  reviewNames,
  scoreFor,
  scoreSummary,
  SCORE_LEVELS,
  type Criterion,
  type Review,
  type Sample,
} from './rubric'

export function blankSheet(title: string, criteria: Criterion[]) {
  return [
    title || 'Bảng tiêu chí đọc Kiều',
    'Mã mẫu: __________',
    ...criteria.map(c =>
      [
        c.label + ' · trọng số ' + c.weight,
        ...SCORE_LEVELS.map(n => n + ' — ' + c.levels[n]),
        'Mức đạt: ____    Nhận xét: ____________________',
      ].join('\n')
    ),
  ].join('\n\n')
}
export function feedbackSheet(s: Sample, review: Review) {
  const summary = scoreSummary(s, review)
  const sections = s.criteria.map(c => {
    const m = s.marks.find(m => m.id === c.id)!
    const score = scoreFor(m, review)
    const lines = [
      c.label + ' · trọng số ' + c.weight,
      score === null ? 'Chưa chấm' : score + '/3 — ' + c.levels[score],
    ]
    if (m.comment.trim()) lines.push('Nhận xét: ' + m.comment)
    if (m.range) lines.push(passageText(excerpt(m.range)))
    return lines.join('\n')
  })
  return [
    s.assignment || 'Bảng tiêu chí đọc Kiều',
    'Mẫu ' + s.code + ' · ' + reviewNames[review],
    ...sections,
    summary.percent === null
      ? 'Chưa có điểm tổng · ' + summary.rated + '/' + summary.total + ' tiêu chí đã chấm'
      : 'Tổng có trọng số: ' +
        summary.earned +
        '/' +
        summary.maximum +
        ' (' +
        summary.percent +
        '%)',
    s.response.trim() && 'Bước tiếp theo: ' + s.response,
  ]
    .filter(Boolean)
    .join('\n\n')
}
