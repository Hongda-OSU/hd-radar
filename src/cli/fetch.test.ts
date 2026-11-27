import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { RadarConfig } from './config.ts'
import { AllSourcesFailed, fetchDay } from './fetch.ts'
import type { RawItem, SourceId } from './items.ts'
import { settle, type Source } from './sources/source.ts'

const config: RadarConfig = {
  sources: {
    hackernews: { enabled: true },
    googlenews: { enabled: true },
    producthunt: { enabled: false },
  },
  news_topics: ['BUSINESS', 'WORLD'],
  limits: { show: 8, questions: 5 },
  notion_project_page_id: 'x',
}

const item = (source: SourceId, feed: string, url: string): RawItem => ({
  source,
  feed,
  title: url,
  url,
  summary: '',
  published_at: null,
  meta: '',
})

const ok = (id: SourceId, urls: string[]): Source => ({
  id,
  fetch: async () => ({ items: urls.map((u) => item(id, id, u)), failed: [] }),
})
const broken = (id: SourceId): Source => ({
  id,
  fetch: async () => {
    throw new Error('boom')
  },
})
const partlyBroken: Source = {
  id: 'googlenews',
  fetch: () =>
    settle([
      [
        'googlenews:BUSINESS',
        async () => [item('googlenews', 'googlenews:BUSINESS', 'https://n1')],
      ],
      [
        'googlenews:WORLD',
        async () => {
          throw new Error('timeout')
        },
      ],
    ]),
}

const run = (sources: Source[]) =>
  fetchDay({
    now: new Date('2026-11-26T15:00:00Z'),
    date: '2026-11-26',
    config,
    sources,
    seen: new Set(),
  })

test('a failed source does not stop the others', async () => {
  const day = await run([
    broken('hackernews'),
    ok('googlenews', ['https://n1', 'https://n2']),
  ])
  assert.deepEqual(day.sources_ok, ['googlenews'])
  assert.deepEqual(day.sources_failed, ['hackernews'])
  assert.deepEqual(day.source_stats, {
    hackernews: { fetched: 0 },
    googlenews: { fetched: 2 },
  })
  assert.equal(day.items.length, 2)
})

test('a partly failed source stays ok and records the failed sub-request', async () => {
  const day = await run([ok('hackernews', ['https://h1']), partlyBroken])
  assert.deepEqual(day.sources_ok, ['hackernews', 'googlenews'])
  assert.deepEqual(day.sources_failed, ['googlenews:WORLD'])
  assert.equal(day.items.length, 2)
})

test('a source whose sub-requests all fail counts as failed', async () => {
  const allBroken: Source = {
    id: 'googlenews',
    fetch: () =>
      settle([
        [
          'googlenews:BUSINESS',
          async () => {
            throw new Error('a')
          },
        ],
      ]),
  }
  const day = await run([ok('hackernews', ['https://h1']), allBroken])
  assert.deepEqual(day.sources_failed, ['googlenews'])
})

test('every source failing is an error', async () => {
  await assert.rejects(
    run([broken('hackernews'), broken('googlenews')]),
    AllSourcesFailed,
  )
})

test('disabled sources are not fetched', async () => {
  let called = false
  const ph: Source = {
    id: 'producthunt',
    fetch: async () => {
      called = true
      return { items: [], failed: [] }
    },
  }
  const day = await run([ok('hackernews', ['https://h1']), ph])
  assert.equal(called, false)
  assert.equal(day.source_stats.producthunt, undefined)
})
