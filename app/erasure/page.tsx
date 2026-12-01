import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ErasureDesk } from '@/components/erasure/erasure-desk'
import './erasure.css'
export const metadata: Metadata = {
  title: 'Xưởng thơ lược chữ Kiều',
  description:
    'Giữ lại những tiếng trong nguyên tác, đối chiếu hai phương án và xuất bài thơ lược chữ có dẫn nguồn.',
}
export default function ErasurePage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở xưởng thơ…
        </div>
      }
    >
      <ErasureDesk />
    </Suspense>
  )
}
