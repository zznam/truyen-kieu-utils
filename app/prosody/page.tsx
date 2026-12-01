import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ProsodyEntry } from '@/components/prosody/prosody-desk'
import './prosody.css'

export const metadata: Metadata = {
  title: 'Phòng khảo sát thi luật',
  description: 'Đối chiếu thanh điệu, vị trí gieo vần và mẫu bằng trắc trong bản văn Truyện Kiều.',
}
export default function ProsodyPage() {
  return (
    <div className="shell page-content prosody">
      <header className="page-heading">
        <h1>Phòng khảo sát thi luật</h1>
        <p>Đọc từng tiếng trong thơ Nguyễn Du và tìm những dòng có cùng cách phối thanh.</p>
      </header>
      <Suspense fallback={<p role="status">Đang mở bản văn…</p>}>
        <ProsodyEntry />
      </Suspense>
    </div>
  )
}
