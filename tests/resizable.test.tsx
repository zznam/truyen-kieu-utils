import assert from 'node:assert/strict'
import test from 'node:test'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '../components/ui/resizable'

test('resizable panels expose a labelled keyboard separator across the resize axis', () => {
  for (const orientation of ['horizontal', 'vertical'] as const) {
    const html = renderToStaticMarkup(
      <ResizablePanelGroup orientation={orientation}>
        <ResizablePanel defaultSize="40%">Văn bản</ResizablePanel>
        <ResizableHandle withHandle aria-label="Điều chỉnh kích thước" />
        <ResizablePanel>Ghi chú</ResizablePanel>
      </ResizablePanelGroup>
    )
    const handle = html.match(/<div\b[^>]*role="separator"[^>]*>/)?.[0]
    assert.ok(handle)
    assert.match(handle, /aria-label="Điều chỉnh kích thước"/)
    assert.match(handle, /tabindex="0"/i)
    const axis = orientation === 'horizontal' ? 'vertical' : 'horizontal'
    assert.ok(handle.includes(`aria-orientation="${axis}"`))
    assert.match(html, /<svg\b[^>]*aria-hidden="true"/)
  }
})
