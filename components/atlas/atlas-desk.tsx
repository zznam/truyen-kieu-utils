'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useLibrary } from '@/components/library-provider'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  ATLAS_KEY,
  emptyAtlas,
  lastLine,
  moveTrail,
  parseAtlas,
  toggleScene,
  visibleScenes,
} from '@/lib/atlas'
import { scenes } from '@/lib/atlas-scenes'
import { ScenePanel } from './scene-panel'
import { CastPanel, ComparePanel } from './connections'
import { PracticePanel, TrailPanel } from './trail-practice'

const sections = ['Cảnh truyện', 'Nhân vật', 'Đối chiếu cảnh', 'Lộ trình', 'Luyện nhớ'] as const
type Section = (typeof sections)[number]

export function AtlasDesk() {
  const { library } = useLibrary()
  const { state, update, ready, storageAvailable } = useLocalStore(
    ATLAS_KEY,
    emptyAtlas,
    parseAtlas
  )
  const params = useSearchParams()
  const sharedId = params.get('scene')
  const shared =
    sharedId && /^\d+$/.test(sharedId) ? scenes.find(s => s.id === Number(sharedId)) : undefined
  const rememberedLink = useRef<number | null>(null)
  useEffect(() => {
    if (!shared) {
      rememberedLink.current = null
      return
    }
    if (!ready || shared.end > state.through || rememberedLink.current === shared.id) return
    // Record an allowed incoming link once. Later changes from another tab keep their place.
    rememberedLink.current = shared.id
    update(current =>
      current.through >= shared.end && current.last !== shared.id
        ? { ...current, last: shared.id }
        : current
    )
  }, [ready, shared, state.through, update])
  const [section, setSection] = useState<Section>('Cảnh truyện')
  const available = visibleScenes(state.through)
  const active =
    available.find(s => s.id === shared?.id) ??
    available.find(s => s.id === state.last) ??
    available[0]
  const next = scenes.find(s => s.end > state.through)
  function open(id: number) {
    update(current =>
      visibleScenes(current.through).some(s => s.id === id) ? { ...current, last: id } : current
    )
    window.history.replaceState(null, '', `/atlas?scene=${id}`)
    setSection('Cảnh truyện')
    requestAnimationFrame(() => document.getElementById('atlas-scene-heading')?.focus())
  }
  function setHorizon(through: number) {
    if (!Number.isInteger(through) || through < 1 || through > lastLine) return
    update(current => ({ ...current, through }))
    if (shared && shared.end > through) window.history.replaceState(null, '', '/atlas')
  }
  const actions = {
    open,
    toggle: (key: 'trail' | 'visits', id: number) => {
      update(current => toggleScene(current, key, id))
    },
  }
  return (
    <div className="shell page-content atlas">
      <header className="page-heading">
        <h1>Bản đồ truyện Kiều</h1>
        <p>
          Lần theo 17 cảnh trong bản văn của Nguyễn Du. Giới hạn đọc giúp bạn khám phá đến đâu, mở
          mạch truyện đến đó.
        </p>
      </header>
      {!ready ? (
        <p role="status">Đang mở bản đồ…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="status">
              Bản đồ đang giữ thay đổi trong phiên này. Bạn có thể tải lộ trình trước khi rời trang.
            </p>
          )}
          <section className="atlas-box atlas-limits">
            <div>
              <h2>Giới hạn đọc</h2>
              <p>
                Đã mở {available.length}/{scenes.length} cảnh, đến dòng {state.through}.
              </p>
            </div>
            <form
              onSubmit={event => {
                event.preventDefault()
                setHorizon(Number(new FormData(event.currentTarget).get('horizon')))
              }}
            >
              <label>
                Dòng cuối được tiết lộ
                <input
                  key={state.through}
                  type="number"
                  min={1}
                  max={lastLine}
                  required
                  name="horizon"
                  defaultValue={state.through}
                />
              </label>
              <button className="button secondary">Áp dụng giới hạn</button>
            </form>
            <div className="atlas-actions">
              <button className="text-link" onClick={() => setHorizon(library.progress)}>
                Dùng vị trí đang đọc (dòng {library.progress})
              </button>
              {next && (
                <>
                  <button className="text-link" onClick={() => setHorizon(next.end)}>
                    Mở thêm một cảnh
                  </button>
                  <button className="text-link" onClick={() => setHorizon(lastLine)}>
                    Mở toàn bộ cốt truyện
                  </button>
                </>
              )}
            </div>
          </section>
          {sharedId !== null && !shared && (
            <p role="status">Liên kết không trỏ tới mốc nào trong bản đồ.</p>
          )}
          {shared && shared.end > state.through && (
            <div className="atlas-box">
              <p>Cảnh trong liên kết nằm ngoài giới hạn đọc hiện tại.</p>
              <button
                className="button secondary"
                onClick={() => {
                  update(current => ({ ...current, through: shared.end, last: shared.id }))
                  setSection('Cảnh truyện')
                }}
              >
                Cho phép mở đến dòng {shared.end}
              </button>
            </div>
          )}
          <div className="atlas-nav" role="group" aria-label="Khám phá bản đồ">
            {sections.map(name => (
              <button
                className="button secondary"
                key={name}
                aria-pressed={name === section}
                onClick={() => setSection(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <div hidden={section !== 'Cảnh truyện'}>
            <ScenePanel available={available} state={state} scene={active} {...actions} />
          </div>
          <div hidden={section !== 'Nhân vật'}>
            <CastPanel available={available} open={open} />
          </div>
          <div hidden={section !== 'Đối chiếu cảnh'}>
            <ComparePanel available={available} />
          </div>
          <div hidden={section !== 'Lộ trình'}>
            <TrailPanel
              available={available}
              state={state}
              {...actions}
              move={(id, by) => update(current => moveTrail(current, id, by))}
            />
          </div>
          <div hidden={section !== 'Luyện nhớ'}>
            <PracticePanel key={state.through} available={available} open={open} />
          </div>
        </>
      )}
    </div>
  )
}
