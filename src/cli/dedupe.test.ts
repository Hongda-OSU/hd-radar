import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dedupe } from './dedupe.ts'
import type { RawItem, SourceId } from './items.ts'

const item = (source: SourceId, url: string): RawItem => ({
  source,
  feed: source,
  title: url,
  url,
  summary: '',
  published_at: null,
  meta: '',
})

test('keeps the first item per URL, so the earlier source wins', () => {
  const r = dedupe(
    [
      item('hackernews', 'https://a'),
      item('showhn', 'https://a'),
      item('showhn', 'https://b'),
    ],
    new Set(),
  )
  assert.deepEqual(
    r.items.map((i) => [i.n, i.source, i.url]),
    [
      [1, 'hackernews', 'https://a'],
      [2, 'showhn', 'https://b'],
    ],
  )
  assert.equal(r.duplicates, 1)
})

test('drops seen URLs and numbers the rest without gaps', () => {
  const r = dedupe(
    [
      item('hackernews', 'https://a'),
      item('hackernews', 'https://b'),
      item('hackernews', 'https://c'),
    ],
    new Set(['https://b']),
  )
  assert.deepEqual(
    r.items.map((i) => [i.n, i.url]),
    [
      [1, 'https://a'],
      [2, 'https://c'],
    ],
  )
  assert.equal(r.skipped_seen, 1)
})

test('treats URLs differing only by surrounding whitespace as the same', () => {
  const r = dedupe(
    [item('hackernews', 'https://a'), item('producthunt', ' https://a\n')],
    new Set(),
  )
  assert.equal(r.items.length, 1)
})
