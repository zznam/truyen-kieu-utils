import type { Metadata } from 'next'
import { Suspense } from 'react'
import { TranslationStudio } from '@/components/translation/translation-studio'
import './translation.css'

export const metadata: Metadata = {
  title: 'Xưởng đối dịch Kiều',
  description: 'Dịch từng dòng Truyện Kiều, đối chiếu các phương án và xuất ấn bản song ngữ.',
}

export default function TranslationPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở xưởng đối dịch…
        </div>
      }
    >
      <TranslationStudio />
    </Suspense>
  )
}
