'use client'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import { circleMinutes } from '@/lib/reading-circle-minutes'
import type { Circle } from '@/lib/reading-circle'

export function CircleExports({ circle }: { circle: Circle }) {
  function download(privateDebrief: boolean) {
    downloadText(
      circleMinutes(circle, privateDebrief),
      privateDebrief ? 'so-dieu-phoi-rieng.txt' : 'bien-ban-vong-doc.txt',
      'text/plain;charset=utf-8'
    )
  }
  return (
    <section className="circle-card">
      <h2>Biên bản buổi đọc</h2>
      <p>
        Bản chung gồm đoạn thơ, câu hỏi, ý chung và các việc hẹn lại. Sổ riêng có thêm tên, lượt
        tham gia và ghi chú điều phối.
      </p>
      <div className="circle-actions">
        <Button variant="outline" onClick={() => download(false)}>
          Tải biên bản chung
        </Button>
        <Button variant="outline" onClick={() => download(true)}>
          Tải sổ điều phối riêng
        </Button>
      </div>
    </section>
  )
}
