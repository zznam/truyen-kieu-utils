import { Suspense } from 'react'
import type { Metadata } from 'next'
import { TimeDesk } from '@/components/narrative-time/time-desk'
import './narrative-time.css'
export const metadata: Metadata = {
  title: 'Thời gian tự sự trong Kiều',
  description: 'Đối chiếu trật tự kể với giả thuyết thời gian các sự kiện trong Truyện Kiều.',
}
export default function NarrativeTimePage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở trục thời gian…
        </p>
      }
    >
      <TimeDesk />
    </Suspense>
  )
}
