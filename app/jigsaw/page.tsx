import { Suspense } from 'react'
import type { Metadata } from 'next'
import { JigsawEntry } from '@/components/jigsaw/jigsaw-desk'
import './jigsaw.css'

export const metadata: Metadata = {
  title: 'Lớp ghép mảnh Kiều',
  description:
    'Tổ chức nhóm chuyên gia, nhóm nhà và các lượt dạy lại dựa trên từng mảnh thơ của Nguyễn Du.',
}
export default function JigsawPage() {
  return (
    <div className="shell page-content jigsaw">
      <header className="page-heading">
        <h1>Lớp ghép mảnh Kiều</h1>
        <p>
          Mỗi nhóm chuyên gia đọc một mảnh thơ, rồi mang dẫn chứng về nhóm nhà để cùng hiểu trọn
          đoạn.
        </p>
      </header>
      <Suspense fallback={<p role="status">Đang chuẩn bị mảnh thơ…</p>}>
        <JigsawEntry />
      </Suspense>
    </div>
  )
}
