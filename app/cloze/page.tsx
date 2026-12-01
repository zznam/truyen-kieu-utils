import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ClozeDesk } from '@/components/cloze/cloze-desk'
import './cloze.css'

export const metadata: Metadata = {
  title: 'Xưởng điền khuyết Kiều',
  description: 'Soạn phiếu điền khuyết trên câu thơ Nguyễn Du và thực hành theo từng tiếng.',
}
export default function ClozePage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở xưởng điền khuyết…
        </div>
      }
    >
      <ClozeDesk />
    </Suspense>
  )
}
