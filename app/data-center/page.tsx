import type { Metadata } from 'next'
import { DataCenter } from '@/components/source-workspaces/data-center'
import { WorkspaceHeading } from '@/components/source-workspaces/shared'
import '../source-workspaces.css'
import './data-center.css'

export const metadata: Metadata = {
  title: 'Kho dữ liệu của tôi',
  description: 'Sao lưu các công cụ Kiều và chọn những mục cần khôi phục giữa các trình duyệt.',
}

export default function DataCenterPage() {
  return (
    <div className="shell page-content source-workspace">
      <WorkspaceHeading title="Kho dữ liệu của tôi">
        Sao lưu các công cụ Kiều và chọn những mục cần khôi phục giữa các trình duyệt.
      </WorkspaceHeading>
      <DataCenter />
    </div>
  )
}
