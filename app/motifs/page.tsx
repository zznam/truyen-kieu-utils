import { Suspense } from 'react'
import type { Metadata } from 'next'
import { MotifDesk } from '@/components/motifs/motif-desk'
import './motifs.css'
export const metadata: Metadata = {
  title: 'Sổ mô-típ Kiều',
  description: 'Lập hành trình cho một mô-típ qua những lần xuất hiện trong bản Truyện Kiều.',
}
export default function MotifsPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở sổ mô-típ…
        </p>
      }
    >
      <MotifDesk />
    </Suspense>
  )
}
