import type { Metadata } from 'next'
import { Suspense } from 'react'
import { DialogueDesk } from '@/components/source-workspaces/dialogue-desk'
import { WorkspaceHeading } from '@/components/source-workspaces/shared'
import '../source-workspaces.css'

export const metadata: Metadata = {
  title: 'Sổ lời thoại Kiều',
  description: 'Gán lời thơ cho từng vai, ghi cách đọc khác và xem lại những dòng chưa xác định.',
}

export default function Page() {
  return (
    <div className="shell page-content source-workspace">
      <WorkspaceHeading title="Sổ lời thoại Kiều">
        Gán lời thơ cho từng vai, ghi cách đọc khác và xem lại những dòng chưa xác định.
      </WorkspaceHeading>
      <Suspense fallback={<p role="status">Đang mở sổ…</p>}>
        <DialogueDesk />
      </Suspense>
    </div>
  )
}
