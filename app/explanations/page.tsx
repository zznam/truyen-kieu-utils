import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ExplanationDesk } from '@/components/explanations/explanation-desk'
import './explanations.css'

export const metadata: Metadata = {
  title: 'Giải nghĩa Truyện Kiều',
  description:
    'Tra từ khó, đọc diễn nghĩa tiếng Việt hiện đại và đối chiếu chú thích của Trương Vĩnh Ký năm 1911.',
}

export default function ExplanationsPage() {
  return (
    <Suspense fallback={<p className="shell page-content">Đang mở kho chú giải…</p>}>
      <ExplanationDesk />
    </Suspense>
  )
}
