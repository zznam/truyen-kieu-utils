import type { Metadata } from 'next'
import { AnthologyDesk } from '@/components/anthologies/anthology-desk'
import './anthologies.css'

export const metadata: Metadata = {
  title: 'Tuyển tập của tôi',
  description: 'Chọn, sắp xếp và chú giải những đoạn Truyện Kiều thành tuyển tập riêng.',
}

export default function AnthologiesPage() {
  return <AnthologyDesk />
}
