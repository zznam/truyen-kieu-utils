import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CrosswordDesk } from '@/components/crosswords/desk'
import './crosswords.css'
export const metadata: Metadata = {
  title: 'Ô chữ Truyện Kiều',
  description: 'Soạn và giải bảng ô chữ tiếng Việt từ dẫn chứng trong Truyện Kiều.',
}
export default function CrosswordsPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở bàn ô chữ…
        </p>
      }
    >
      <CrosswordDesk />
    </Suspense>
  )
}
