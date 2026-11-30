import type { Metadata } from 'next'
import { WorksheetDesk } from '@/components/classroom/worksheet-desk'
import './classroom.css'

export const metadata: Metadata = {
  title: 'Phiếu học Kiều',
  description: 'Soạn và in phiếu đọc Truyện Kiều với ngữ liệu và hướng dẫn chấm.',
}

export default function ClassroomPage() {
  return <WorksheetDesk />
}
