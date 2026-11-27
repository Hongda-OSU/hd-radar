import { getJson } from '../http.ts'
import type { RawItem } from '../items.ts'
import { clip, htmlToText } from '../text.ts'
import type { Source } from './source.ts'

const API = 'https://hacker-news.firebaseio.com/v0'
const LIMIT = 30

export type HnItem = {
  id: number
  type?: string
  title?: string
  url?: string
  text?: string
  score?: number
  descendants?: number
  time?: number
  dead?: boolean
  deleted?: boolean
}

export const discussionUrl = (id: number | string) =>
  `https://news.ycombinator.com/item?id=${id}`

export function parseHnItem(it: HnItem | null): RawItem | null {
  if (!it || it.dead || it.deleted || !it.title) return null
  return {
    source: 'hackernews',
    feed: 'hackernews',
    title: it.title,
    url: it.url ?? discussionUrl(it.id),
    summary: clip(htmlToText(it.text ?? ''), 300),
    published_at: it.time ? new Date(it.time * 1000).toISOString() : null,
    meta: `${it.score ?? 0} points, ${it.descendants ?? 0} comments`,
  }
}

/** Front page, in official topstories order. */
export const hackernews: Source = {
  id: 'hackernews',
  async fetch() {
    const ids = (await getJson<number[]>(`${API}/topstories.json`)).slice(
      0,
      LIMIT,
    )
    const results = await Promise.allSettled(
      ids.map((id) => getJson<HnItem | null>(`${API}/item/${id}.json`)),
    )
    const items = results.flatMap((r) => {
      const item = r.status === 'fulfilled' ? parseHnItem(r.value) : null
      return item ? [item] : []
    })
    if (ids.length > 0 && items.length === 0)
      throw new Error('every front-page item failed to load')
    return { items, failed: [] }
  },
}
