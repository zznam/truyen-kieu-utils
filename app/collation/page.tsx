import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CollationDesk } from '@/components/collation/collation-desk'
import './collation.css'
export const metadata: Metadata = {
  title: 'Bàn đối chiếu dị bản',
  description: 'Căn dòng, quyết định văn bản và lập bảng khảo dị cho các bản chép Truyện Kiều.',
}
export default function CollationPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở bàn đối chiếu…
        </div>
      }
    >
      <CollationDesk />
    </Suspense>
  )
}
