import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LexiconDesk } from '@/components/lexicon/lexicon-desk'
import './lexicon.css'

export const metadata: Metadata = {
  title: 'Sổ tay từ Kiều',
  description: 'Tự biên soạn nghĩa của từ, đối chiếu dẫn chứng và in bảng từ của bản Truyện Kiều.',
}
export default function LexiconPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở sổ tay từ Kiều…
        </p>
      }
    >
      <LexiconDesk />
    </Suspense>
  )
}
