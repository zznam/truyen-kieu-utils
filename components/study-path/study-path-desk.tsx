'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useLocalStore } from '@/hooks/use-local-store'
import { excerpt } from '@/lib/reading-room'
import {
  activities,
  defaultPath,
  markStep,
  newPathBook,
  parsePathBook,
  pathUrl,
  readPathQuery,
  STUDY_PATH_KEY,
  PATH_HISTORY_LIMIT,
  type StudyPath,
} from '@/lib/study-path'
import { PathBuilder } from './path-builder'

function PathSharing({ href, storageAvailable }: { href: string; storageAvailable: boolean }) {
  const [copyMessage, setCopyMessage] = useState('')
  const [manualLink, setManualLink] = useState('')
  async function copyLink() {
    const url = new URL(href, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setCopyMessage('Đã sao chép liên kết lộ trình.')
      setManualLink('')
    } catch {
      setManualLink(url)
      setCopyMessage('Chọn và sao chép liên kết bên dưới.')
    }
  }
  return (
    <div className="path-share">
      <div className="path-buttons">
        <button className="button secondary" onClick={copyLink}>
          Sao chép liên kết lộ trình
        </button>
        <button className="text-button" onClick={() => window.print()}>
          In phiếu lộ trình
        </button>
      </div>
      <p className="muted small">
        Liên kết chỉ chứa số dòng và thứ tự hoạt động. Dấu hoàn thành được giữ trên trình duyệt này.
      </p>
      <p role="status">{copyMessage}</p>
      {manualLink && (
        <label>
          Liên kết để sao chép
          <input value={manualLink} readOnly onFocus={e => e.target.select()} />
        </label>
      )}
      {!storageAvailable && (
        <p role="alert">
          Bộ nhớ trình duyệt chưa khả dụng. Dấu hoàn thành chỉ được giữ trong phiên này.
        </p>
      )}
    </div>
  )
}

function StudySheet({ path }: { path: StudyPath }) {
  const { state, ready, storageAvailable, update } = useLocalStore(
    STUDY_PATH_KEY,
    newPathBook,
    parsePathBook
  )
  const href = pathUrl(path)
  const done = state.records.find(item => pathUrl(item.path) === href)?.done ?? []
  const lines = excerpt(path)
  const rangeQuery = '?from=' + path.start + '&to=' + path.end
  return (
    <>
      <PathBuilder key={href} initial={path} />
      <div className="path-sheet">
        <section aria-labelledby="path-passage" className="path-excerpt">
          <h2 id="path-passage">
            Dòng {path.start}–{path.end}
          </h2>
          <blockquote>
            {lines.map(line => (
              <p key={line.id}>{line.text}</p>
            ))}
          </blockquote>
          <p>
            Nguyễn Du, <cite>Truyện Kiều</cite> · Bản văn trong ứng dụng
          </p>
          <Link className="text-button" href={'/full?line=' + path.start}>
            Xem trong nguyên tác
          </Link>
        </section>
        <section aria-labelledby="path-tasks">
          <h2 id="path-tasks">Các bước đọc</h2>
          <p role="status" className="muted">
            {done.length === path.steps.length
              ? 'Đã hoàn thành lộ trình.'
              : 'Đã xong ' + done.length + ' / ' + path.steps.length + ' bước.'}
          </p>
          <ol className="path-tasks">
            {path.steps.map(id => (
              <li key={id}>
                <h3>
                  <Link target="_blank" rel="noopener noreferrer" href={'/' + id + rangeQuery}>
                    {activities[id][0]} <span aria-hidden="true">↗</span>
                    <span className="sr-only"> (mở thẻ mới)</span>
                  </Link>
                </h3>
                <p>{activities[id][1]}</p>
                <label>
                  <input
                    type="checkbox"
                    disabled={!ready}
                    checked={done.includes(id)}
                    onChange={e => {
                      const checked = e.target.checked
                      update(book => markStep(book, path, id, checked))
                    }}
                  />{' '}
                  Đã xong<span className="sr-only"> · {activities[id][0]}</span>
                </label>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <PathSharing key={href} href={href} storageAvailable={storageAvailable} />
      {state.records.length > 0 && (
        <details className="path-history">
          <summary>Lộ trình đã đánh dấu ({state.records.length})</summary>
          <p className="muted small">
            Giữ tối đa {PATH_HISTORY_LIMIT} lộ trình vừa đánh dấu. Bỏ hết dấu để xóa một lộ trình
            khỏi danh sách.
          </p>
          <ul>
            {state.records.map(record => (
              <li key={pathUrl(record.path)}>
                <Link href={pathUrl(record.path)}>
                  Dòng {record.path.start}–{record.path.end} ·{' '}
                  {record.path.steps.map(id => activities[id][0]).join(' → ')}
                </Link>
                <small>
                  {record.done.length} / {record.path.steps.length} bước
                </small>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

export function StudyPathDesk() {
  const params = useSearchParams()
  const path = readPathQuery(params.toString())
  return (
    <div className="shell page-content study-path">
      <header className="page-heading">
        <h1>Lộ trình đọc một đoạn Kiều</h1>
        <p>Chọn một đoạn thơ, xếp các hoạt động theo thứ tự rồi gửi lộ trình cho bạn đọc.</p>
      </header>
      {path ? (
        <StudySheet path={path} />
      ) : (
        <div role="alert">
          <p>Liên kết có khoảng dòng hoặc hoạt động không hợp lệ.</p>
          <Link className="button secondary" href={pathUrl(defaultPath)}>
            Mở lộ trình mẫu
          </Link>
        </div>
      )}
    </div>
  )
}
