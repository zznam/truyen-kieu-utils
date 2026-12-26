'use client'
import { useState } from 'react'
import { ArrowRight, RotateCcw, Sparkles, Flower2 } from 'lucide-react'
import { couplets, type Verse } from '@/lib/kieu'
import { PassageCard } from '@/components/passage-card'
import { Interpretation } from '@/components/interpretation'
import { useGamification } from '@/components/gamification-provider'
export default function Divination() {
  const { track, ready } = useGamification()
  const [reflected, setReflected] = useState(false)
  const [reflectionMessage, setReflectionMessage] = useState('')
  const [question, setQuestion] = useState('')
  const [includeQuestion, setIncludeQuestion] = useState(false)
  const [selected, setSelected] = useState<Verse[] | null>(null)
  const [history, setHistory] = useState<Verse[][]>([])
  function draw() {
    const options = couplets.filter(pair => pair[0].id !== selected?.[0].id)
    const pair = options[Math.floor(Math.random() * options.length)]
    if (selected) setHistory(current => [selected, ...current].slice(0, 5))
    setSelected(pair)
    setIncludeQuestion(false)
    setReflected(false)
    setReflectionMessage('')
  }
  return (
    <div className="shell page-content">
      <header className="page-heading centered">
        <div className="eyebrow">MỘT NÉT VĂN HÓA, MỘT CHÚT DUYÊN</div>
        <h1>Bạn có một tâm sự?</h1>
        <p>Gửi vào câu chữ. Để một vần Kiều cùng bạn nghĩ suy.</p>
      </header>
      <div className="ritual-layout">
        <div className="ritual-panel">
          <span className="feature-icon clay">
            <Flower2 size={28} />
          </span>
          <h2>Gieo một duyên thơ</h2>
          <p>
            Hít thở thật chậm, nghĩ về điều đang ở trong lòng. Một đoạn Kiều ngẫu nhiên sẽ là điểm
            bắt đầu cho cảm nhận của riêng bạn.
          </p>
          <label htmlFor="question">
            Điều bạn đang nghĩ đến <span className="muted">(không bắt buộc)</span>
          </label>
          <textarea
            id="question"
            maxLength={500}
            placeholder="Một điều mong mỏi, một nỗi băn khoăn…"
            value={question}
            onChange={event => {
              setQuestion(event.target.value)
              setIncludeQuestion(false)
            }}
            rows={4}
          />
          <div className="input-caption">
            <span>Tâm sự chỉ ở trên thiết bị này, trừ khi bạn chọn gửi kèm lúc bình giải.</span>
            <span>{question.length}/500</span>
          </div>
          <button className="button primary wide" onClick={draw}>
            {selected ? <RotateCcw size={17} /> : <Sparkles size={17} />}
            {selected ? 'Gieo một duyên mới' : 'Đón nhận câu Kiều'}
            <ArrowRight size={17} />
          </button>
          <p className="ritual-note">
            Một trải nghiệm văn hóa để chiêm nghiệm và giải trí. Câu thơ không dự đoán tương lai.
          </p>
        </div>
        <div className="ritual-result" aria-live="polite">
          {selected ? (
            <>
              <PassageCard passage={selected} label="CÂU KIỀU GỬI BẠN" />
              <div className="reflection">
                <span className="eyebrow">MỘT GỢI Ý ĐỂ NGẪM</span>
                <h3>Điều gì trong câu thơ chạm đến bạn?</h3>
                <p>
                  Hãy thử đọc lại thật chậm. Một hình ảnh, một từ, hay một cảm xúc có thể gợi cho
                  bạn một góc nhìn mới.
                </p>
                <button
                  className="button secondary"
                  disabled={!ready || reflected}
                  onClick={() => {
                    const credited = track({ type: 'reflect', id: crypto.randomUUID() })
                    setReflected(true)
                    setReflectionMessage(
                      credited
                        ? 'Đã ghi nhận trong Vườn tri âm.'
                        : 'Bạn đã nhận đủ 3 phần thưởng chiêm nghiệm hôm nay. Hãy tiếp tục đọc theo nhịp riêng.'
                    )
                  }}
                >
                  {reflected ? 'Đã ghi dấu chiêm nghiệm' : 'Đánh dấu đã chiêm nghiệm'}
                </button>
                {reflectionMessage && <p role="status">{reflectionMessage}</p>}
                {question.trim() && (
                  <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0 accent-primary"
                      checked={includeQuestion}
                      onChange={event => setIncludeQuestion(event.target.checked)}
                    />
                    Gửi kèm tâm sự của tôi cho Google Gemini khi bình giải
                  </label>
                )}
                <Interpretation
                  key={`${selected[0].id}-${includeQuestion}`}
                  text={selected.map(verse => verse.text).join('\n')}
                  question={includeQuestion ? question : undefined}
                />
              </div>
            </>
          ) : (
            <div className="waiting-poem">
              <span>“</span>
              <blockquote>
                Thiện căn ở tại lòng ta,
                <br />
                Chữ tâm kia mới bằng ba chữ tài.
              </blockquote>
              <p>NGUYỄN DU · TRUYỆN KIỀU</p>
              <div className="waiting-decoration">✳</div>
            </div>
          )}
        </div>
      </div>
      {history.length > 0 && (
        <section className="history-section">
          <div className="section-heading">
            <h2>Những duyên thơ vừa gặp</h2>
            <span className="muted small">Trong phiên này · tối đa 5 đoạn</span>
          </div>
          <div className="collection-grid">
            {history.map((pair, index) => (
              <PassageCard key={`${pair[0].id}-${index}`} passage={pair} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
