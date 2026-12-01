import { useState } from 'react'
import Link from 'next/link'
import { anchoredText } from '@/lib/marginalia'
import { excerpt } from '@/lib/reading-room'
import { downloadText } from '@/components/download-text'
import { relations, sourceKey } from '@/lib/motifs'
import { trailPath, trailText, type Trail } from '@/lib/motifs-trail'

export function SharePanel({ trail }: { trail: Trail }) {
  const [message, setMessage] = useState('')
  const path = trailPath(trail)
  return (
    <details className="mot-panel">
      <summary>Chia sẻ đường mô-típ</summary>
      <p>
        Bản chia sẻ gồm {trail.stops.length} dấu theo bộ lọc hiện tại, đoạn thơ và kiểu liên hệ. Tên
        hồ sơ, dạng tự đặt, chức năng và lời bình giữ riêng.
      </p>
      {trail.stops.length > 0 && (
        <div className="mot-actions">
          <Link prefetch={false} className="text-button" href={path}>
            Mở bản chia sẻ
          </Link>
          <button
            className="button secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(new URL(path, window.location.origin).href)
                setMessage('Đã sao chép đường dẫn.')
              } catch {
                setMessage('Mở bản chia sẻ để sao chép địa chỉ từ thanh trình duyệt.')
              }
            }}
          >
            Chép đường dẫn
          </button>
          <button
            className="text-button"
            onClick={() =>
              downloadText(trailText(trail), 'duong-mo-tip-kieu.txt', 'text/plain;charset=utf-8')
            }
          >
            Tải đường dẫn chứng
          </button>
        </div>
      )}
      <p role="status">{message}</p>
    </details>
  )
}
export function SharedView({ trail }: { trail: Trail | null }) {
  const numbers = new Map(trail?.stops.map((s, i) => [sourceKey(s), i + 1]))
  return (
    <div className="shell page-content mot-page">
      <header className="mot-heading">
        <h1>Đường mô-típ được chia sẻ</h1>
        <p>Nguyễn Du · Truyện Kiều · bản văn trong ứng dụng</p>
      </header>
      <Link prefetch={false} className="text-button" href="/motifs">
        Mở sổ mô-típ cá nhân
      </Link>
      {!trail ? (
        <p role="status">
          Đường dẫn không hợp lệ. Kiểm tra lại các vị trí và liên hệ của bản chia sẻ.
        </p>
      ) : (
        <section className="mot-panel">
          <ol className="mot-list">
            {trail.stops.map((s, i) => (
              <li id={'stop-' + (i + 1)} key={sourceKey(s)}>
                <h2>
                  {i + 1}. «{anchoredText(s)}»
                </h2>
                <Link prefetch={false} className="text-button" href={'/full?line=' + s.line}>
                  Dòng {s.line}, tiếng {s.first + 1}–{s.last + 1}
                </Link>
                <blockquote>
                  {excerpt(s).map(v => (
                    <div key={v.id}>
                      {v.id} · {v.text}
                    </div>
                  ))}
                </blockquote>
                {trail.links
                  .filter(l => l.from === sourceKey(s))
                  .map(l => (
                    <a key={l.to} className="text-button" href={'#stop-' + numbers.get(l.to)}>
                      {relations[l.type]} → dấu {numbers.get(l.to)}
                    </a>
                  ))}
              </li>
            ))}
          </ol>
          <button
            className="button secondary"
            onClick={() =>
              downloadText(trailText(trail), 'duong-mo-tip-kieu.txt', 'text/plain;charset=utf-8')
            }
          >
            Tải đường dẫn chứng
          </button>
        </section>
      )}
    </div>
  )
}
