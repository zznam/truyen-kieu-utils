import assert from 'node:assert/strict'
import test from 'node:test'
import {
  bookmarkFile,
  bookmarkLink,
  bookmarkText,
  LINK_LIMIT,
  mergeBookmarks,
  removeBookmarks,
  undoRemoval,
  readBookmarkFile,
  readBookmarkHash,
} from '../lib/bookmark-exchange'
import { emptyLibrary } from '../lib/library'

test('exchange preserves edition references and treats either line of a pair as the same bookmark', () => {
  const ids = [2, 1, 129, 3257]
  assert.deepEqual(readBookmarkFile(bookmarkFile(ids)), [1, 129, 3256])
  const link = bookmarkLink(ids)
  assert.equal(link, '/saved#cau=1,129,3256')
  assert.deepEqual(readBookmarkHash('#cau=2,129,3257,1'), [1, 129, 3256])
  assert.match(bookmarkText([129]), /Nguyễn Du, Truyện Kiều \(dòng 129,/)
})
test('a damaged or oversized bookmark transfer rejects the whole batch', () => {
  const file = JSON.parse(bookmarkFile([1]))
  for (const patch of [
    { format: 'other' },
    { version: 2 },
    { edition: 'another' },
    { lines: [1, 9999] },
    { lines: ['2'] },
    { lines: Array(4000).fill(1) },
  ]) {
    assert.equal(readBookmarkFile(JSON.stringify({ ...file, ...patch })), null)
  }
  assert.equal(readBookmarkFile('{'), null)
  for (const hash of [
    '#cau=',
    '#cau=2,-3',
    '#cau=2,9999',
    '#cau=2a',
    '#cau=1&extra=true',
    '#cau=' +
      Array(LINK_LIMIT + 1)
        .fill('2')
        .join(','),
  ]) {
    assert.equal(readBookmarkHash(hash), null, hash)
  }
})
test('restoration extends the latest library idempotently with reading preferences intact', () => {
  const library = { ...emptyLibrary(), progress: 129, fontSize: 26, saved: [5, 1] }
  const next = mergeBookmarks(library, [2, 3, 129, 130])
  assert.deepEqual(next, { ...library, saved: [5, 1, 3, 129, 130] })
  assert.equal(mergeBookmarks(next, [1, 4, 129]), next)
  assert.equal(mergeBookmarks(next, [3, 0]), next)
  assert.deepEqual(library.saved, [5, 1])
})

test('removal is all or nothing and undo restores order without rolling back other tabs', () => {
  const library = { ...emptyLibrary(), saved: [129, 1, 3256, 5] }
  assert.equal(removeBookmarks(library, [2, 7]), null)
  assert.equal(removeBookmarks(library, [1, 9999]), null)
  const removal = removeBookmarks(library, [2, 1, 3257])!
  assert.deepEqual(removal.after, [129, 5])
  const updated = { ...library, saved: removal.after, progress: 88, fontSize: 30 }
  assert.deepEqual(undoRemoval(updated, removal), { ...updated, saved: library.saved })
  for (const saved of [[5, 129], [], [129, 5, 7]]) {
    const changed = { ...updated, saved }
    assert.equal(undoRemoval(changed, removal), changed)
  }
})
