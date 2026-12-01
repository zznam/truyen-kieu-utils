import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PatternEntry } from '@/components/word-patterns/pattern-desk'
import './word-patterns.css'

export const metadata: Metadata = {
  title: 'Mẫu từ trong Kiều',
  description:
    'Khảo sát cụm tiếng lặp, những tiếng đứng gần và sự khác biệt giữa hai đoạn trong Truyện Kiều.',
}

export default function WordPatternsPage() {
  return (
    <div className="shell page-content patterns">
      <header className="page-heading">
        <h1>Mẫu từ trong Kiều</h1>
        <p>
          Khám phá những cụm tiếng trở lại trong thơ Nguyễn Du. Chọn một mẫu để xem nó đi cùng tiếng
          nào và xuất hiện cách nhau bao xa.
        </p>
      </header>
      <Suspense fallback={<p role="status">Đang mở bản văn…</p>}>
        <PatternEntry />
      </Suspense>
    </div>
  )
}
