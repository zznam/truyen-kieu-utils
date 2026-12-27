'use client'

import * as React from 'react'
import { DayPicker, type ChevronProps } from '@daypicker/react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react'

import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'

export type CalendarProps = React.ComponentProps<typeof DayPicker>

const chevrons = { left: ChevronLeft, right: ChevronRight, up: ChevronUp, down: ChevronDown }

function CalendarChevron({ orientation = 'down', className, style }: ChevronProps) {
  const Icon = chevrons[orientation]
  return <Icon aria-hidden="true" className={cn('h-4 w-4', className)} style={style} />
}

const navigationButton = cn(
  buttonVariants({ variant: 'outline' }),
  'absolute top-0 h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 aria-disabled:pointer-events-none'
)

function Calendar({
  className,
  classNames,
  components,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      navLayout="around"
      showOutsideDays={showOutsideDays}
      className={cn('p-3', className)}
      classNames={{
        months: 'relative flex w-fit flex-col gap-4 sm:flex-row',
        month: 'relative',
        month_caption: 'flex h-7 items-center justify-center',
        caption_label: 'inline-flex items-center gap-1 text-sm font-medium',
        dropdowns: 'flex items-center gap-2',
        dropdown_root: 'relative inline-flex rounded-md focus-within:ring-2 focus-within:ring-ring',
        dropdown: 'absolute inset-0 z-10 w-full cursor-pointer opacity-0',
        button_previous: cn(navigationButton, 'start-1'),
        button_next: cn(navigationButton, 'end-1'),
        month_grid: 'mt-4 w-full border-collapse',
        weekdays: 'flex',
        weekday: 'w-9 rounded-md text-[0.8rem] font-normal text-muted-foreground',
        week: 'mt-2 flex w-full',
        day: 'relative h-9 w-9 p-0 text-center text-sm focus-within:z-20',
        day_button: cn(buttonVariants({ variant: 'ghost' }), 'h-9 w-9 p-0 font-normal'),
        // DayPicker marks the grid cell. Keep the nested button in charge of keyboard focus.
        selected:
          '[&:not(.day-range-middle)>button]:bg-primary [&:not(.day-range-middle)>button]:text-primary-foreground',
        range_start: 'rounded-s-md bg-accent',
        range_end: 'rounded-e-md bg-accent',
        range_middle:
          'day-range-middle bg-accent text-accent-foreground first:rounded-s-md last:rounded-e-md',
        today: '[&>button]:rounded-md [&>button]:bg-accent [&>button]:text-accent-foreground',
        outside: 'text-muted-foreground aria-selected:opacity-50',
        disabled: 'text-muted-foreground [&>button]:opacity-50',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{ Chevron: CalendarChevron, ...components }}
      {...props}
    />
  )
}
Calendar.displayName = 'Calendar'

export { Calendar }
