import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CitationDesk } from '@/components/source-workspaces/citation-desk'
import { WorkspaceHeading } from '@/components/source-workspaces/shared'
import '../source-workspaces.css'

export const metadata: Metadata = {
  title: 'Sổ trích dẫn Kiều',
  description: 'Chọn đoạn thơ, so từng dòng với bản chép và xuất trích dẫn có nguồn.',
}

export default function Page() {
  return (
    <div className="shell page-content source-workspace">
      <WorkspaceHeading title="Sổ trích dẫn Kiều">
        Chọn đoạn thơ, so từng dòng với bản chép và xuất trích dẫn có nguồn.
      </WorkspaceHeading>
      <Suspense fallback={<p role="status">Đang mở sổ…</p>}>
        <CitationDesk />
      </Suspense>
    </div>
  )
}
