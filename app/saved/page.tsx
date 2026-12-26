import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { SavedLibrary } from '@/components/saved/saved-library'
import './saved.css'

export const metadata: Metadata = {
  title: 'Những câu Kiều đã lưu',
  description: 'Tra cứu, chọn và tải về những đoạn thơ đã lưu trong trình duyệt này.',
}

export default function SavedPage() {
  return (
    <div className="shell page-content saved-page">
      <header className="page-heading">
        <div className="eyebrow">MỘT GÓC CỦA RIÊNG BẠN</div>
        <h1>Những câu thơ ở lại.</h1>
        <p>Lưu một câu hay, giữ một cảm xúc. Bộ sưu tập được lưu trên trình duyệt này.</p>
        <Link className="text-link" href="/anthologies">
          Biên soạn tuyển tập từ dấu trang <ArrowRight size={16} />
        </Link>
        <Link className="text-link" href="/ebooks?source=saved">
          Đọc dấu trang ngoại tuyến
        </Link>
      </header>
      <SavedLibrary />
    </div>
  )
}
