import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AtlasDesk } from '@/components/atlas/atlas-desk'
import './atlas.css'

export const metadata: Metadata = {
  title: 'Bản đồ truyện Kiều',
  description:
    'Theo dấu nhân vật và đối chiếu các cảnh trong Truyện Kiều theo giới hạn đọc của bạn.',
}
export default function AtlasPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở bản đồ…
        </p>
      }
    >
      <AtlasDesk />
    </Suspense>
  )
}
