'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  addMember,
  limits,
  roleNames,
  rotateRoles,
  setRole,
  type Circle,
  type CircleChange,
  type CircleRole,
} from '@/lib/reading-circle'

export function Roster({ circle, change }: { circle: Circle; change: CircleChange }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const plan = circle.phase === 'plan'
  return (
    <section className="circle-card">
      <h2>Thành viên và vai đọc</h2>
      {plan && (
        <form
          onSubmit={event => {
            event.preventDefault()
            if (change(latest => addMember(latest, name))) {
              setName('')
              setMessage('')
            } else setMessage('Hãy dùng một tên khác hoặc kiểm tra số chỗ còn trống.')
          }}
        >
          <label>
            Tên gọi trong nhóm
            <input
              required
              maxLength={limits.name}
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>
          <Button disabled={!name.trim() || circle.members.length >= limits.members}>
            Thêm thành viên
          </Button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      <ul>
        {circle.members.map(person => (
          <li className="circle-row" key={person.name}>
            <b>{person.name}</b>
            <select
              aria-label={`Vai của ${person.name}`}
              value={person.role ?? ''}
              onChange={e => {
                const value = e.target.value as CircleRole | ''
                change(latest => setRole(latest, person.name, value || null))
              }}
            >
              <option value="">Thành viên</option>
              {Object.entries(roleNames).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            {plan && (
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Bỏ ${person.name} khỏi danh sách`}
                onClick={() =>
                  change(latest =>
                    latest.phase === 'plan'
                      ? { ...latest, members: latest.members.filter(p => p.name !== person.name) }
                      : latest
                  )
                }
              >
                Bỏ
              </Button>
            )}
          </li>
        ))}
      </ul>
      {circle.members.length > 1 && (
        <Button
          variant="outline"
          disabled={!circle.members.some(p => p.role)}
          onClick={() => change(rotateRoles)}
        >
          Chuyển vai sang ghế kế
        </Button>
      )}
    </section>
  )
}
