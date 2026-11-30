'use client'

import { useSearchParams, usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useLocalStore } from '@/hooks/use-local-store'
import { CircleExports } from './circle-exports'
import { CIRCLE_KEY, newCircle, parseCircle, type CircleChange } from '@/lib/reading-circle'
import { CirclePlan } from './circle-plan'
import { CircleLive } from './circle-live'

export function CircleDesk() {
  const { state, ready, storageAvailable, update } = useLocalStore(
    CIRCLE_KEY,
    newCircle,
    parseCircle
  )
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const projecting = params.get('view') === 'group'
  function setProjecting(value: boolean) {
    const next = new URLSearchParams(params.toString())
    if (value) next.set('view', 'group')
    else next.delete('view')
    const query = next.toString()
    router.replace(query ? pathname + '?' + query : pathname, { scroll: false })
  }
  const change: CircleChange = recipe =>
    update(latest => (latest.meeting === state.meeting ? recipe(latest) : latest))
  return (
    <div className={`shell page-content circle-desk ${projecting ? 'circle-projecting' : ''}`}>
      {!projecting && (
        <header className="page-heading">
          <h1>Vòng đọc Kiều</h1>
          <p>Soạn chương trình và điều phối một buổi đọc trực tiếp cùng nhóm.</p>
        </header>
      )}
      {!ready ? (
        <p role="status">Đang mở buổi đọc…</p>
      ) : (
        <>
          {!projecting && !storageAvailable && (
            <p role="alert">
              Trình duyệt chưa thể lưu. Buổi đọc tiếp tục trong bộ nhớ của trang này.
            </p>
          )}
          {projecting && state.phase !== 'live' && (
            <section className="circle-card">
              <h1>Màn chiếu vòng đọc</h1>
              <p>
                {state.phase === 'closed' ? 'Buổi đọc đã kết thúc.' : 'Đang chờ bắt đầu buổi đọc.'}
              </p>
              <Button variant="outline" onClick={() => setProjecting(false)}>
                Rời màn hình chung
              </Button>
            </section>
          )}
          {!projecting && state.phase === 'plan' && (
            <CirclePlan key={state.meeting} circle={state} change={change} />
          )}
          {state.phase === 'live' && (
            <CircleLive
              key={state.meeting}
              circle={state}
              change={change}
              projecting={projecting}
              setProjecting={setProjecting}
            />
          )}
          {!projecting && state.phase === 'closed' && (
            <>
              <section className="circle-card">
                <h2>{state.title}</h2>
                <p>
                  Đã kết thúc sau {state.active + 1}/{state.stops.length} chặng.
                </p>
              </section>
              <CircleExports circle={state} />
              <section className="circle-card">
                <h2>Buổi tiếp theo</h2>
                <p>Tải biên bản cần giữ trước khi thay buổi đọc hiện tại.</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (window.confirm('Thay toàn bộ buổi đọc này bằng một buổi trống?')) {
                      const meeting = crypto.randomUUID()
                      change(latest => (latest.phase === 'closed' ? newCircle(meeting) : latest))
                      setProjecting(false)
                    }
                  }}
                >
                  Mở buổi đọc mới
                </Button>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
