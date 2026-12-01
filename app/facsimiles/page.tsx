import type { Metadata } from 'next'
import { Suspense } from 'react'
import { FacsimileDesk } from '@/components/facsimiles/facsimile-desk'
import './facsimiles.css'
export const metadata: Metadata = {
  title: 'Bàn đối chiếu ảnh bản Kiều',
  description:
    'Nối các vùng trên ảnh bản Kiều với dòng nguyên tác, ghi xuất xứ và đọc theo thứ tự của trang.',
}
export default function FacsimilePage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở bàn đối chiếu…
        </div>
      }
    >
      <FacsimileDesk />
    </Suspense>
  )
}
