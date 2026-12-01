import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SourceDesk } from '@/components/sources/source-desk'
import './sources.css'

export const metadata: Metadata = {
  title: 'Tủ sách tham khảo',
  description: 'Lập thư mục, đánh giá nguồn và đối chiếu ấn bản khi viết về Truyện Kiều.',
}
export default function SourcesPage() {
  return (
    <Suspense
      fallback={
        <div role="status" className="shell page-content">
          Đang mở tủ sách…
        </div>
      }
    >
      <SourceDesk />
    </Suspense>
  )
}
