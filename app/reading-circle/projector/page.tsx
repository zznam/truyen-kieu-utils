'use client'

import { useLocalStore } from '@/hooks/use-local-store'
import { CIRCLE_KEY, newCircle, parseCircle } from '@/lib/reading-circle'
import { SharedStage } from '@/components/reading-circle/shared-stage'
import '../reading-circle.css'

export default function ProjectorPage() {
  const { ready, state, storageAvailable } = useLocalStore(CIRCLE_KEY, newCircle, parseCircle)
  return (
    <div className="shell page-content circle-desk circle-projecting">
      <h1>Màn chiếu vòng đọc</h1>
      {!ready ? (
        <p role="status">Đang mở màn chiếu…</p>
      ) : state.phase === 'live' ? (
        <SharedStage circle={state} />
      ) : (
        <p role="status">
          {!storageAvailable
            ? 'Hãy trình chiếu ngay trên trang điều phối khi trình duyệt chặn lưu trữ.'
            : state.phase === 'closed'
              ? 'Buổi đọc đã kết thúc.'
              : 'Đang chờ người điều phối bắt đầu buổi đọc trên trình duyệt này.'}
        </p>
      )}
    </div>
  )
}
