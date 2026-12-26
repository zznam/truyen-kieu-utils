'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { Command, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { quickChoices } from '@/lib/quick-navigation'
import { verses } from '@/lib/kieu'

export default function QuickSearch({ close }: { close: () => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const choices = quickChoices(query)

  return (
    <Command
      label="Tìm trang, công cụ hoặc dòng thơ"
      shouldFilter={false}
      loop
      vimBindings={false}
      value={selected || choices[0]?.href || ''}
      onValueChange={setSelected}
    >
      <CommandInput
        autoFocus
        placeholder="Thử “dị bản”, “dòng 129” hoặc “trăm năm”"
        maxLength={160}
        value={query}
        onValueChange={value => {
          setQuery(value)
          setSelected('')
        }}
      />
      <CommandList>
        {!choices.length && (
          <p role="status" className="quick-error">
            Không có dòng này. Nhập số dòng từ 1 đến {verses.length}.
          </p>
        )}
        {choices.map(({ name, href, description }) => (
          <CommandItem
            key={href}
            value={href}
            onSelect={() => {
              close()
              router.push(href)
            }}
          >
            <span>
              <strong>{name}</strong>
              <span>{description}</span>
            </span>
            <ArrowUpRight aria-hidden="true" />
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  )
}
