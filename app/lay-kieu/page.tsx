import type { Metadata } from 'next'
import Link from 'next/link'
import { TopicBrowser } from '@/components/poetry-workshop/topic-browser'
import { PoemGenerator } from '@/components/poetry-workshop/poem-generator'

export const metadata: Metadata = {
  title: 'Lẩy Kiều',
  description: 'Tìm đoạn thơ theo chủ đề, ghép cặp lục bát theo vần và đối chiếu với câu gốc.',
}

export default function LayKieuPage() {
  return (
    <div className="shell page-content">
      <header className="page-heading">
        <div className="eyebrow">CÂU XƯA, CẢM HỨNG MỚI</div>
        <h1>Để Kiều nói hộ lòng bạn.</h1>
        <p>Tìm một câu thơ hợp tâm tình. Hoặc thử ghép những vần lục bát theo cách riêng.</p>
        <Link className="button secondary" href="/lay-kieu/workshop">
          Mở xưởng Lẩy Kiều
        </Link>
      </header>
      <TopicBrowser />
      <PoemGenerator />
    </div>
  )
}
