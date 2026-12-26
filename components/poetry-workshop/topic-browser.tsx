'use client'

import { useMemo, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { topics, topicPassages } from '@/lib/kieu'
import { PassageCard } from '@/components/passage-card'
import { useGamification } from '@/components/gamification-provider'

export function TopicBrowser() {
  const { track } = useGamification()
  const [topic, setTopic] = useState('all')
  const [offset, setOffset] = useState(0)
  const passages = useMemo(() => topicPassages(topic), [topic])
  const visible = Array.from(
    { length: Math.min(6, passages.length) },
    (_, index) => passages[(offset + index) % passages.length]
  )

  return (
    <>
      <div className="section-heading">
        <h2>Bạn tìm cảm hứng gì?</h2>
        <button
          className="text-button"
          onClick={() => setOffset(Math.floor(Math.random() * passages.length))}
        >
          <Shuffle size={16} />
          Đổi gợi ý
        </button>
      </div>
      <div className="topic-tabs" role="group" aria-label="Chủ đề câu thơ">
        {topics.map(item => (
          <button
            key={item.id}
            aria-pressed={topic === item.id}
            className={topic === item.id ? 'active' : ''}
            onClick={() => {
              setTopic(item.id)
              setOffset(0)
              if (item.id !== 'all')
                track({ type: 'explore', id: `topic:${item.id}`, topic: item.id })
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="collection-grid">
        {visible.map(pair => (
          <PassageCard key={pair[0].id} passage={pair} />
        ))}
      </div>
    </>
  )
}
