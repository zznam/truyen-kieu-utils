import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CaptionEntry } from '@/components/captions/caption-desk'
import './captions.css'

export const metadata: Metadata = {
  title: 'Phụ đề ngâm Kiều',
  description: 'Căn từng thẻ phụ đề theo bản ngâm và xuất SRT, WebVTT từ nguyên văn Truyện Kiều.',
}
export default function CaptionsPage() {
  return (
    <div className="shell page-content captions">
      <header className="page-heading">
        <h1>Phụ đề ngâm Kiều</h1>
        <p>Căn lời thơ vào bản ngâm bằng mốc vào và ra của từng thẻ phụ đề.</p>
      </header>
      <Suspense fallback={<p role="status">Đang mở phụ đề…</p>}>
        <CaptionEntry />
      </Suspense>
    </div>
  )
}
