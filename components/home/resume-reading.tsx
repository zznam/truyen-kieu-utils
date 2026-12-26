'use client'

import Link from 'next/link'
import { ArrowRight, BookOpen } from 'lucide-react'
import { useLibrary } from '@/components/library-provider'

export function ResumeReading() {
  const { library } = useLibrary()
  return (
    <Link href={`/full?line=${library.progress}`} className="button primary">
      <BookOpen size={18} />
      {library.progress > 1 ? 'Đọc tiếp từ dòng ' + library.progress : 'Mở trang Kiều'}
      <ArrowRight size={17} />
    </Link>
  )
}
