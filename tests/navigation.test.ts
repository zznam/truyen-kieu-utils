import assert from 'node:assert/strict'
import test from 'node:test'
import { quickChoices } from '../lib/quick-navigation'
import { activities, findDestinations, studyTools } from '../lib/study-tools'

test('the directory and quick navigation share one destination for every study tool', () => {
  const routes = quickChoices('').map(item => item.href)
  assert.equal(new Set(routes).size, routes.length)
  assert.equal(studyTools.length, 35)
  for (const tool of studyTools) {
    assert.ok(routes.includes(tool.href))
    assert.ok(activities.includes(tool.activity))
    assert.equal(quickChoices(tool.name)[0].href, tool.href)
  }
})

test('tool searches fold Vietnamese, distinguish all terms and promote a title match', () => {
  for (const query of [
    'đối   dịch',
    'DỊCH ĐỐI',
    'doi dich'.normalize('NFD'),
    'đối dịch'.normalize('NFD'),
  ]) {
    assert.equal(findDestinations(studyTools, query)[0].href, '/translation')
  }
  assert.deepEqual(findDestinations(studyTools, 'doi dich khongtimthay'), [])
  assert.equal(quickChoices('sách offline')[0].href, '/ebooks')
  assert.equal(quickChoices('sao lưu')[0].href, '/data-center')
  assert.equal(quickChoices('mo tip')[0].href, '/motifs')
  assert.equal(quickChoices('mô-típ')[0].href, '/motifs')
  assert.equal(quickChoices('!!!')[0].href, '/full?q=%21%21%21')
  assert.equal(quickChoices('tho')[0].href, '/erasure')
  assert.equal(quickChoices('thơ')[0].href, '/erasure')
  assert.equal(quickChoices('thoi gi')[0].href, '/narrative-time')
})

test('line jumps use exact edition IDs and text searches encode the full query', () => {
  for (const input of ['129', 'dòng 129', '#129', ' DONG  129 ']) {
    const [line] = quickChoices(input)
    assert.equal(line.href, '/full?line=129')
    assert.match(line.description, /\p{L}/u)
  }
  assert.equal(quickChoices('3257')[0].href, '/full?line=3257')
  assert.deepEqual(quickChoices('0'), [])
  assert.deepEqual(quickChoices('#3258'), [])
  const text = 'trăm năm & ai? #dòng'
  const result = new URL(quickChoices(text)[0].href, 'http://localhost')
  assert.equal(result.pathname, '/full')
  assert.deepEqual([...result.searchParams], [['q', text]])
})
