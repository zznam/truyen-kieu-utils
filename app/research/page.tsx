import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ResearchDesk } from '@/components/research/research-desk'
import './research.css'

export const metadata: Metadata = {
  title: 'Bàn tra cứu Kiều',
  description: 'Tra cứu, đối chiếu từ ngữ và lưu dẫn chứng từ bản Truyện Kiều trong ứng dụng.',
}

export default function ResearchPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở bàn tra cứu…
        </div>
      }
    >
      <ResearchDesk />
    </Suspense>
  )
}
