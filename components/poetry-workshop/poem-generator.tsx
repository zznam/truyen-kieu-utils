'use client'
import { useState } from 'react'
import { Feather, Shuffle, ArrowRight, Copy, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Interpretation } from '@/components/interpretation'
import { useGamification } from '@/components/gamification-provider'

import { downloadText } from '@/components/download-text'
import {
  encodeWorkshopShare,
  generatedPoemText,
  readGeneratedPairs,
  type GeneratedPair,
} from '@/lib/poetry-workshop'

export function PoemGenerator() {
  const { track } = useGamification()
  const [count, setCount] = useState('2')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState<GeneratedPair[]>([])
  const [excluded, setExcluded] = useState<string[]>([])
  const chosen = results.filter(item => !excluded.includes(item.stanza.id))
  const pairs = encodeWorkshopShare(chosen.map(item => item.stanza))
  async function generate() {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/lay-kieu?count=${count}`)
      const data = response.ok ? await response.json() : null
      if (data?.success !== true) {
        setError('Chưa thể ghép câu thơ. Hãy thử lại sau.')
        return
      }
      const parsed = readGeneratedPairs(data.data?.results, Number(count))
      if (!parsed) {
        setError('Không đối chiếu được câu ghép với bản văn. Hãy thử lại.')
        return
      }
      setResults(parsed)
      setExcluded([])
      track({ type: 'create', id: crypto.randomUUID() })
    } catch {
      setError('Chưa thể nhận câu ghép. Hãy kiểm tra kết nối và thử lại.')
    } finally {
      setLoading(false)
    }
  }
  const combined = results.map(item => item.six.text + '\n' + item.eight.text).join('\n\n')
  async function copy() {
    try {
      await navigator.clipboard.writeText(generatedPoemText(results))
      toast.success('Đã sao chép bài Lẩy Kiều')
    } catch {
      toast.error('Chưa thể sao chép. Bạn có thể chọn văn bản trực tiếp.')
    }
  }
  return (
    <section className="compose-section">
      <div>
        <div className="eyebrow">
          <Feather size={17} /> GÓC THỬ NGHIỆM
        </div>
        <h2>Thử một cách ghép mới.</h2>
        <p>
          Ghép câu sáu với câu tám từ những vị trí khác nhau. Vần cuối câu lục được đối chiếu với
          tiếng thứ sáu câu bát.
        </p>
        <p className="muted small">
          Đây là gợi ý ghép theo vần chữ, chưa kiểm tra đầy đủ luật thanh và ý nghĩa. Hãy đọc lại để
          tìm sự kết hợp bạn yêu thích.
        </p>
        <div className="compose-controls">
          <label htmlFor="pair-count" className="sr-only">
            Số cặp câu
          </label>
          <select
            id="pair-count"
            disabled={loading}
            value={count}
            onChange={event => setCount(event.target.value)}
          >
            {[1, 2, 4, 8, 16].map(value => (
              <option key={value} value={value}>
                {value} cặp câu
              </option>
            ))}
          </select>
          <button className="button primary" disabled={loading} onClick={generate}>
            {loading ? <Loader2 size={17} className="animate-spin" /> : <Shuffle size={17} />}
            {loading ? 'Đang ghép…' : 'Ghép Lẩy Kiều'}
          </button>
        </div>
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="compose-result" aria-live="polite">
        {results.length ? (
          <>
            <div className="section-heading">
              <span className="eyebrow">BẢN GHÉP CỦA BẠN</span>
              <button className="icon-button" aria-label="Sao chép bài Lẩy Kiều" onClick={copy}>
                <Copy size={17} />
              </button>
            </div>
            {results.map((item, index) => (
              <div className="composed-pair" key={`${item.six.id}-${item.eight.id}-${index}`}>
                <label className="muted small">
                  <input
                    type="checkbox"
                    checked={!excluded.includes(item.stanza.id)}
                    onChange={event => {
                      const checked = event.target.checked
                      setExcluded(current =>
                        checked
                          ? current.filter(id => id !== item.stanza.id)
                          : [...current, item.stanza.id]
                      )
                    }}
                  />{' '}
                  Chọn cặp {index + 1}
                </label>
                <blockquote>
                  <p>{item.six.text}</p>
                  <p>{item.eight.text}</p>
                </blockquote>
                <div className="source-links">
                  <Link href={`/full?line=${item.six.id}`}>Gốc dòng {item.six.id}</Link>
                  <span>+</span>
                  <Link href={`/full?line=${item.eight.id}`}>Gốc dòng {item.eight.id}</Link>
                </div>
              </div>
            ))}
            <p className="muted small" role="status">
              Đã chọn {chosen.length}/{results.length} cặp để chỉnh sửa hoặc tải về.
            </p>
            <div className="compose-controls">
              {pairs && (
                <Link
                  className="button secondary"
                  href={'/lay-kieu/workshop?pairs=' + encodeURIComponent(pairs)}
                >
                  Sửa trong xưởng
                </Link>
              )}
              <button
                className="text-button"
                disabled={!chosen.length}
                onClick={() =>
                  downloadText(
                    generatedPoemText(chosen),
                    'lay-kieu.txt',
                    'text/plain;charset=utf-8'
                  )
                }
              >
                Tải các cặp đã chọn có nguồn
              </button>
              <button
                className="text-button"
                onClick={() =>
                  setExcluded(chosen.length ? results.map(item => item.stanza.id) : [])
                }
              >
                {chosen.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
              </button>
            </div>
            <Interpretation key={combined} text={combined} />
          </>
        ) : (
          <div className="empty-state">
            <Feather size={30} />
            <h3>Một vần thơ đang chờ bạn</h3>
            <p>Chọn số cặp câu rồi bắt đầu ghép.</p>
            <ArrowRight size={20} />
          </div>
        )}
      </div>
    </section>
  )
}
