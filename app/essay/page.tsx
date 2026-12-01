import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EssayDesk } from '@/components/essay/essay-desk'
import './essay.css'
export const metadata: Metadata = {
  title: 'Bàn lập luận Kiều',
  description: 'Viết nghị luận văn học, thử phản đề và dẫn thơ từ bản Truyện Kiều trong ứng dụng.',
}
export default function EssayPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở bàn lập luận…
        </div>
      }
    >
      <EssayDesk />
    </Suspense>
  )
}
