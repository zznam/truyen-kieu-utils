'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { localDay } from '@/lib/gamification'
import {
  createPlan,
  emptyPlans,
  importPlan,
  limits,
  parsePlans,
  PLAN_KEY,
  updatePlan,
  type Recipe,
} from '@/lib/reading-plan'
import { PlanTransfer } from './plan-transfer'
import { PlanBuilder } from './plan-builder'
import { PlanWorkspace } from './plan-workspace'

export function ReadingPlanner() {
  const suggested = useSuggestedExcerpt()
  const { state, ready, update, storageAvailable } = useLocalStore(PLAN_KEY, emptyPlans, parsePlans)
  const [today, setToday] = useState('')
  const [requestedBuilder, setBuilding] = useState<boolean | null>(null)
  const building = requestedBuilder ?? Boolean(suggested)
  const [opened, setOpened] = useState<string | null>(null)
  useEffect(() => {
    const refresh = () => setToday(localDay())
    refresh()
    const timer = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  // Each tab keeps its editing target until that plan disappears. The shelf's
  // remembered choice seeds a new visit and supplies a fallback after deletion.
  const selectedId = state.plans.some(p => p.id === opened) ? opened : state.active
  const plan = state.plans.find(p => p.id === selectedId)
  useEffect(() => setOpened(selectedId), [selectedId])
  function add(recipe: Recipe) {
    const id = crypto.randomUUID()
    const changed = update(shelf => createPlan(shelf, id, recipe))
    if (changed) {
      setOpened(id)
      setBuilding(false)
    }
    return changed
  }
  return (
    <div className="shell page-content read-plan">
      <header className="page-heading">
        <h1>Lịch đọc Kiều</h1>
        <p>Chọn những ngày có thể đọc, chia bản văn thành từng buổi và ghi đến dòng bạn đã dừng.</p>
      </header>
      {!ready || !today ? (
        <p role="status">Đang mở lịch đọc…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="alert">Trình duyệt chưa thể lưu. Lịch và tiến độ chỉ còn trong phiên này.</p>
          )}
          <PlanTransfer
            plan={plan}
            full={state.plans.length >= limits.plans}
            add={incoming => {
              const id = crypto.randomUUID()
              let name: string | null = null
              update(shelf => {
                const next = importPlan(shelf, incoming, id)
                if (next !== shelf) name = next.plans.at(-1)!.title
                return next
              })
              return name
            }}
          />
          {plan && (
            <section className="plan-toolbar">
              <label>
                Lịch đang mở
                <select
                  value={plan.id}
                  onChange={e => {
                    const id = e.target.value
                    setOpened(id)
                    update(s => (s.plans.some(p => p.id === id) ? { ...s, active: id } : s))
                    setBuilding(false)
                  }}
                >
                  {state.plans.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="outline"
                disabled={!building && state.plans.length >= limits.plans}
                onClick={() => setBuilding(!building)}
              >
                {building ? 'Đóng biểu mẫu' : 'Lập thêm lịch'}
              </Button>
            </section>
          )}
          {(!plan || building) && (
            <PlanBuilder
              key={suggested ? suggested.start + '-' + suggested.end : 'new'}
              today={today}
              range={suggested}
              create={add}
            />
          )}
          {plan && !building && (
            <PlanWorkspace
              key={plan.id}
              plan={plan}
              today={today}
              change={recipe => update(s => updatePlan(s, plan.id, recipe))}
              remove={() => {
                if (!window.confirm('Xóa lịch này cùng tiến độ và ghi chú của lịch?')) return
                update(s => {
                  const plans = s.plans.filter(p => p.id !== plan.id)
                  return {
                    ...s,
                    plans,
                    active: s.active === plan.id ? (plans[0]?.id ?? null) : s.active,
                  }
                })
              }}
            />
          )}
        </>
      )}
    </div>
  )
}
