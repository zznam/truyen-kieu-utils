'use client'

import { useEffect, useRef, useState } from 'react'
import { Sparkles, Loader2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'

const WAIT_LIMIT_MS = 30_000

type InterpretationState =
  | { status: 'idle' | 'waiting' | 'ready' }
  | { status: 'notice'; message: string }

function unavailable(status: number) {
  switch (status) {
    case 400:
      return 'Hãy kiểm tra lại đoạn thơ và độ dài tâm sự trước khi gửi.'
    case 429:
      return 'Có quá nhiều yêu cầu bình giải. Bạn hãy thử lại sau ít phút.'
    case 502:
      return 'Dịch vụ chưa cung cấp được bình giải. Bạn hãy thử lại sau.'
    case 503:
      return 'Phần bình giải AI chưa được bật. Bạn vẫn có thể đọc, lưu và chia sẻ câu thơ.'
    case 504:
      return 'Dịch vụ bình giải chưa phản hồi. Bạn hãy thử lại sau.'
    default:
      return 'Chưa thể tải bình giải. Bạn hãy thử lại sau.'
  }
}

export function Interpretation({ text, question }: { text: string; question?: string }) {
  const [state, setState] = useState<InterpretationState>({ status: 'idle' })
  // Keep the last answer during retries. Each passage or sharing choice has a fresh key.
  const [answer, setAnswer] = useState('')
  const controller = useRef<AbortController | null>(null)
  const waiting = state.status === 'waiting'

  useEffect(() => () => controller.current?.abort(), [])

  function stopWaiting() {
    controller.current?.abort()
    controller.current = null
    setState({
      status: 'notice',
      message: 'Đã dừng chờ phản hồi. Không thể thu hồi nội dung đã gửi.',
    })
  }

  async function analyze() {
    if (controller.current) return
    const request = new AbortController()
    controller.current = request
    setState({ status: 'waiting' })
    const timer = window.setTimeout(() => {
      if (request.signal.aborted) return
      request.abort()
      controller.current = null
      setState({ status: 'notice', message: unavailable(504) })
    }, WAIT_LIMIT_MS)
    try {
      const response = await fetch('/api/analyze-lay-kieu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, question }),
        signal: request.signal,
      })
      if (request.signal.aborted) return
      if (!response.ok) {
        setState({ status: 'notice', message: unavailable(response.status) })
        return
      }
      const data = await response.json()
      if (request.signal.aborted) return
      if (data?.success !== true || typeof data.data !== 'string' || !data.data.trim()) {
        setState({ status: 'notice', message: 'Chưa có bình giải cho đoạn này. Bạn hãy thử lại.' })
        return
      }
      setAnswer(data.data.trim())
      setState({ status: 'ready' })
    } catch (error) {
      if (request.signal.aborted) return
      const message =
        error instanceof SyntaxError
          ? 'Không đọc được phản hồi bình giải. Bạn hãy thử lại.'
          : 'Không thể kết nối để bình giải. Bạn hãy kiểm tra kết nối mạng rồi thử lại.'
      setState({ status: 'notice', message })
    } finally {
      window.clearTimeout(timer)
      // A cancelled request may finish after the reader starts another one.
      if (controller.current === request) controller.current = null
    }
  }
  return (
    <div className="interpretation">
      <p className="privacy-note">
        Khi chọn bình giải AI, bạn gửi đoạn thơ{question ? ' và tâm sự của mình' : ''} đến Google
        Gemini. Bình giải AI có thể chưa chính xác.
      </p>
      <button type="button" className="button secondary" onClick={waiting ? stopWaiting : analyze}>
        {waiting ? <Loader2 size={17} className="animate-spin" /> : <Sparkles size={17} />}
        {waiting ? 'Dừng chờ' : state.status === 'idle' ? 'Gợi mở cùng AI' : 'Bình giải lại'}
      </button>
      <div aria-live="polite">
        {waiting && (
          <p className="privacy-note">Đang bình giải… Dừng chờ không thu hồi nội dung đã gửi.</p>
        )}
        {state.status === 'notice' && (
          <p className="notice" role="status">
            {state.message}
          </p>
        )}
        {answer && (
          <div className="markdown">
            <ReactMarkdown skipHtml disallowedElements={['img']}>
              {answer}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  )
}
