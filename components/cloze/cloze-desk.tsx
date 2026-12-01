'use client'

import { useRef, useState } from 'react'
import { TextCursorInput } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  activityFile,
  clozePaper,
  CLOZE_KEY,
  CLOZE_LIMITS,
  editTeacherNote,
  initialDraft,
  isPlayable,
  parseDraft,
  readActivity,
  type Activity,
  type ClozeDraft,
} from '@/lib/cloze'
import { Author, type EditActivity } from './author'
import { ActivitySession } from './activity-session'

export function ClozeDesk() {
  const { state, ready, storageAvailable, update } = useLocalStore(
    CLOZE_KEY,
    initialDraft,
    parseDraft
  )
  const suggested = useSuggestedExcerpt()
  const [session, setSession] = useState<{ activity: Activity; imported: boolean } | null>(null)
  const [keySheet, setKeySheet] = useState(false)
  const [message, notify] = useState('')
  const [sessionId, setSessionId] = useState(0)
  const request = useRef(0)
  const activity = session?.activity ?? state.activity
  const teacherKey = !session && keySheet
  const playable = isPlayable(activity)
  const paper = clozePaper(activity, teacherKey)
  const edit: EditActivity = recipe =>
    update(old => {
      const next = recipe(old.activity)
      return next === old.activity ? old : { ...old, activity: next }
    })
  function begin(a: Activity, imported: boolean) {
    request.current++
    setSession({ activity: a, imported })
    setSessionId(id => id + 1)
    setKeySheet(false)
    notify('')
  }
  function replaceDraft(replacement: ClozeDraft, shown: ClozeDraft) {
    if (!window.confirm('Thay bản đang soạn cùng ghi chú riêng bằng nội dung đã chọn?')) return
    if (
      !update(latest => (JSON.stringify(shown) === JSON.stringify(latest) ? replacement : latest))
    ) {
      notify('Bản soạn đã đổi. Hãy kiểm tra lại trước khi thay.')
      return
    }
    request.current++
    setKeySheet(false)
    setSession(null)
    notify('Đã mở bản soạn.')
  }
  async function openFile(file: File | undefined, privateCopy: boolean) {
    if (!file) return
    const token = ++request.current
    try {
      if (file.size > CLOZE_LIMITS.fileBytes) throw new Error()
      const raw = JSON.parse(await file.text())
      if (request.current !== token) return
      if (privateCopy) {
        const draft = raw?.format === 'kieu-cloze-private-v1' ? parseDraft(raw.draft) : null
        if (!draft) throw new Error()
        replaceDraft(draft, state)
      } else {
        const a = readActivity(raw)
        if (!a) throw new Error()
        begin(a, true)
      }
    } catch {
      if (token === request.current) notify('Tệp không hợp lệ cho bản Kiều này.')
    }
  }
  return (
    <div className="shell page-content cz-desk">
      <div className="cz-screen">
        <header className="cz-heading">
          <TextCursorInput size={36} aria-hidden="true" />
          <div>
            <h1>Xưởng điền khuyết Kiều</h1>
            <p>Chọn tiếng trong nguyên tác để soạn phiếu thơ hoặc giao bài làm trực tiếp.</p>
          </div>
        </header>
        {!storageAvailable && (
          <p role="alert">
            Bộ nhớ trình duyệt không khả dụng. Tải bản sao riêng để giữ phần đang soạn.
          </p>
        )}
        <p role="status">{message}</p>
        {!ready ? (
          <p>Đang mở xưởng…</p>
        ) : (
          <>
            {session ? (
              <>
                <div className="cz-actions cz-toolbar">
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (window.confirm('Kết thúc lượt làm và trở về bản soạn?')) {
                        request.current++
                        setSession(null)
                        notify('')
                      }
                    }}
                  >
                    Trở về bản soạn
                  </Button>
                  {session.imported && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        replaceDraft(
                          { version: 1, activity: session.activity, teacherNote: '' },
                          state
                        )
                      }
                    >
                      Dùng bài đã nhận làm bản soạn
                    </Button>
                  )}
                </div>
                <ActivitySession key={sessionId} activity={session.activity} />
              </>
            ) : (
              <>
                <div className="cz-panel cz-toolbar">
                  <div className="cz-actions">
                    <Button
                      disabled={!isPlayable(state.activity)}
                      onClick={() => begin(state.activity, false)}
                    >
                      Mở lượt làm thử
                    </Button>
                    <Button
                      variant="outline"
                      disabled={!isPlayable(state.activity)}
                      onClick={() =>
                        downloadText(
                          activityFile(state.activity),
                          'bai-dien-khuyet.json',
                          'application/json'
                        )
                      }
                    >
                      Tải bài giao cho người học
                    </Button>
                  </div>
                  <label>
                    Mở bài tập được giao (.json)
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={e => {
                        const f = e.currentTarget.files?.[0]
                        e.currentTarget.value = ''
                        void openFile(f, false)
                      }}
                    />
                  </label>
                  <details>
                    <summary>Bản soạn riêng</summary>
                    <p>
                      Bản sao riêng giữ cả gợi ý và ghi chú của người soạn. Bài giao chỉ chứa nội
                      dung bài tập.
                    </p>
                    <div className="cz-actions">
                      <Button
                        variant="outline"
                        onClick={() =>
                          downloadText(
                            JSON.stringify({ format: 'kieu-cloze-private-v1', draft: state }),
                            'ban-soan-dien-khuyet.json',
                            'application/json'
                          )
                        }
                      >
                        Tải bản sao riêng
                      </Button>
                      <Button variant="ghost" onClick={() => replaceDraft(initialDraft(), state)}>
                        Soạn bài mới
                      </Button>
                    </div>
                    <label>
                      Khôi phục bản soạn riêng
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={e => {
                          const f = e.currentTarget.files?.[0]
                          e.currentTarget.value = ''
                          void openFile(f, true)
                        }}
                      />
                    </label>
                  </details>
                </div>
                <Author
                  edit={edit}
                  activity={state.activity}
                  teacherNote={state.teacherNote}
                  setNote={value =>
                    update(latest => editTeacherNote(latest, state.teacherNote, value))
                  }
                  suggested={suggested}
                  notify={notify}
                />
              </>
            )}
            {playable && (
              <section className="cz-panel cz-paper-tools">
                <h2>Phiếu trên giấy</h2>
                {!session && (
                  <label>
                    Phiên bản để in
                    <select
                      value={teacherKey ? 'key' : 'pupil'}
                      onChange={e => setKeySheet(e.target.value === 'key')}
                    >
                      <option value="pupil">Phiếu người học</option>
                      <option value="key">Phiếu kèm đáp án</option>
                    </select>
                  </label>
                )}
                <div className="cz-actions">
                  <Button variant="outline" onClick={() => window.print()}>
                    In {teacherKey ? 'phiếu đáp án' : 'phiếu người học'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      downloadText(
                        paper,
                        teacherKey ? 'dap-an-dien-khuyet.txt' : 'phieu-dien-khuyet.txt',
                        'text/plain;charset=utf-8'
                      )
                    }
                  >
                    Tải phiếu TXT
                  </Button>
                </div>
                <details>
                  <summary>Xem trước bản in</summary>
                  <pre>{paper}</pre>
                </details>
              </section>
            )}
          </>
        )}
      </div>
      {playable && <div className="cz-print">{paper}</div>}
    </div>
  )
}
