import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Reader } from '@/components/reader/reader'
import './quote-finder.css'
import './reader.css'

export const metadata: Metadata = {
  title: 'Đọc Truyện Kiều',
  description:
    'Đọc toàn văn, tra số dòng, tìm câu thơ và mở một đoạn Truyện Kiều theo phạm vi bạn chọn.',
}

export default function ReaderPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở trang thơ…
        </div>
      }
    >
      <Reader />
    </Suspense>
  )
}
