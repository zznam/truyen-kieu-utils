import type { Metadata } from 'next'
import { WritingWorkshop } from '@/components/workshop/writing-workshop'
import './workshop.css'

export const metadata: Metadata = {
  title: 'Sổ viết lục bát',
  description:
    'Viết thơ của riêng bạn, thử nhịp lục bát, tìm tiếng cùng vần và đối chiếu từng lần sửa.',
}

export default function WorkshopPage() {
  return <WritingWorkshop />
}
