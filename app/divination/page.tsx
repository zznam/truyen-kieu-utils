import type { Metadata } from 'next'
import { DivinationWorkspace } from '@/components/divination/divination-workspace'

export const metadata: Metadata = {
  title: 'Bói Kiều',
  description: 'Gieo một duyên thơ và chiêm nghiệm cùng một đoạn Truyện Kiều ngẫu nhiên.',
}

export default function DivinationPage() {
  return (
    <div className="shell page-content">
      <header className="page-heading centered">
        <div className="eyebrow">MỘT NÉT VĂN HÓA, MỘT CHÚT DUYÊN</div>
        <h1>Bạn có một tâm sự?</h1>
        <p>Gửi vào câu chữ. Để một vần Kiều cùng bạn nghĩ suy.</p>
      </header>
      <DivinationWorkspace />
    </div>
  )
}
