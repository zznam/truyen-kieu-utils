import type { Metadata } from 'next'
import { Suspense } from 'react'
import { WebDesk } from '@/components/character-web/web-desk'
import './character-web.css'
export const metadata: Metadata = {
  title: 'Mạng nhân vật Kiều',
  description: 'Lập hồ sơ quan hệ nhân vật Truyện Kiều bằng dẫn chứng và lần theo các đường nối.',
}
export default function CharacterWebPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở mạng nhân vật…
        </p>
      }
    >
      <WebDesk />
    </Suspense>
  )
}
