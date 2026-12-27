import assert from 'node:assert/strict'
import test from 'node:test'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ResponsiveContainer } from 'recharts'
import { Calendar } from '../components/ui/calendar'
import { ChartContainer, ChartLegendContent, ChartTooltipContent } from '../components/ui/chart'

test('calendar renders a selectable range with accessible navigation and disabled days', () => {
  const day = (date: number) => new Date(2026, 11, date)
  const html = renderToStaticMarkup(
    <Calendar
      mode="range"
      defaultMonth={day(1)}
      selected={{ from: day(7), to: day(9) }}
      disabled={day(10)}
      labels={{ labelPrevious: () => 'Tháng trước', labelNext: () => 'Tháng sau' }}
    />
  )
  assert.match(html, /aria-label="Tháng trước"/)
  assert.match(html, /aria-label="Tháng sau"/)
  const cells = html.match(/<td\b[^>]*>.*?<\/td>/g) ?? []
  const selected = cells.filter(cell => cell.includes('aria-selected="true"'))
  assert.equal(selected.length, 3)
  assert.match(selected[1], /day-range-middle/)
  assert.match(selected[1], /data-day="2026-12-08"[^>]*><button/)
  assert.match(html, /data-day="2026-12-10"[^>]*><button[^>]* disabled/)
})

function renderChartContent(children: React.ReactElement) {
  // A fixed outer size lets the responsive chart render without a browser measurement.
  const config = { views: { label: 'Lượt đọc', color: '#345' } }
  return renderToStaticMarkup(
    <ResponsiveContainer width={400} height={200}>
      <ChartContainer config={config}>{children}</ChartContainer>
    </ResponsiveContainer>
  )
}

test('chart content keeps zero values, series labels and the full formatter payload', () => {
  const payload = [{ graphicalItemId: 'series-1', dataKey: 'views', name: 'views', value: 0 }]
  const tooltip = renderChartContent(<ChartTooltipContent active payload={payload} />)
  assert.match(tooltip, /Lượt đọc/)
  assert.match(tooltip, />0<\/span>/)
  const formatted = renderChartContent(
    <ChartTooltipContent
      active
      payload={payload}
      formatter={(value, name, item, index, series) => {
        assert.equal(name, 'views')
        assert.equal(series[index], item)
        return `${value} lượt`
      }}
    />
  )
  assert.match(formatted, /0 lượt/)
  const legend = renderChartContent(
    <ChartLegendContent payload={[{ dataKey: 'views', value: 'views' }]} />
  )
  assert.match(legend, /Lượt đọc/)
})
