import type { Metadata } from 'next'
import { Suspense } from 'react'
import { MarginaliaDesk } from '@/components/marginalia/marginalia-desk'
import './marginalia.css'

export const metadata: Metadata = {
  title: 'Sổ chú giải Kiều',
  description: 'Đánh dấu cụm thơ, ghi chú theo lớp và so sánh cách đọc Truyện Kiều.',
}
export default function MarginaliaPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="shell page-content">
          Đang mở sổ chú giải…
        </p>
      }
    >
      <MarginaliaDesk />
    </Suspense>
  )
}
