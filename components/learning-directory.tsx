'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  BookOpen,
  Feather,
  GraduationCap,
  HardDrive,
  CalendarDays,
} from 'lucide-react'
import { activities, findDestinations, studyTools, type Activity } from '@/lib/study-tools'

const activityIcons = {
  'Đọc và tìm hiểu': BookOpen,
  'Viết và biên tập': Feather,
  'Chuẩn bị cho lớp': GraduationCap,
  'Sao lưu và khôi phục': HardDrive,
  'Lập lịch và tập đọc': CalendarDays,
}

export function LearningDirectory() {
  const [activity, setActivity] = useState<Activity | ''>('')
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const tools = activity ? studyTools.filter(item => item.activity === activity) : studyTools
  const visible = findDestinations(tools, query)

  function resetFilters() {
    setQuery('')
    setActivity('')
    search.current?.focus()
  }

  return (
    <section className="home-learning" id="cong-cu" aria-labelledby="learning-title">
      <div className="eyebrow">
        <span className="tiny-line" /> TRA CỨU · SÁNG TÁC · GIẢNG DẠY
      </div>
      <h2 id="learning-title">Bàn học Kiều</h2>
      <div className="learning-filters">
        <label>
          Tìm công cụ
          <input
            ref={search}
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Tên công cụ hoặc việc muốn làm"
          />
        </label>
        <label>
          Hoạt động
          <select value={activity} onChange={e => setActivity(e.target.value as Activity | '')}>
            <option value="">Tất cả hoạt động</option>
            {activities.map(name => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        {(activity || query) && (
          <button className="text-button" onClick={resetFilters}>
            Xóa bộ lọc
          </button>
        )}
      </div>
      <p className="muted small" role="status">
        {visible.length
          ? visible.length + ' công cụ'
          : 'Chưa tìm thấy công cụ phù hợp. Thử một từ ngắn hơn hoặc chọn tất cả hoạt động.'}
      </p>
      {activities.map(name => {
        const group = visible.filter(item => item.activity === name)
        if (!group.length) return null
        const Icon = activityIcons[name]
        return (
          <div key={name} className="learning-group">
            <h3>
              <Icon size={19} aria-hidden="true" />
              {name} <span>{group.length}</span>
            </h3>
            <div className="home-learning-grid">
              {group.map(({ href, name, description }) => (
                <Link href={href} prefetch={false} key={href} className="home-learning-link">
                  <h4>
                    {name} <ArrowUpRight size={16} aria-hidden="true" />
                  </h4>
                  <p>{description}</p>
                </Link>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}
