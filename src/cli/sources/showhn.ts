import { DAY_MS } from '../date.ts'
import { getJson } from '../http.ts'
import type { RawItem } from '../items.ts'
import { clip, htmlToText } from '../text.ts'
import { discussionUrl } from './hackernews.ts'
import type { Source } from './source.ts'

const LIMIT = 10

export type AlgoliaHit = {
  objectID: string
  title?: string
  url?: string | null
  story_text?: string | null
  points?: number | null
  num_comments?: number | null
  created_at?: string
}

/** Top posts by points; the API call already limits them to the last 24 hours. */
export function parseShowHn(hits: AlgoliaHit[]): RawItem[] {
  return hits
    .filter((h) => h.title)
    .sort((a, b) => (b.points ?? 0) - (a.points ?? 0))
    .slice(0, LIMIT)
    .map((h) => ({
      source: 'showhn',
      feed: 'showhn',
      title: h.title!,
      url: h.url || discussionUrl(h.objectID),
      summary: clip(htmlToText(h.story_text ?? ''), 300),
      published_at: h.created_at ?? null,
      meta: `${h.points ?? 0} points, ${h.num_comments ?? 0} comments`,
    }))
}

export const showhn: Source = {
  id: 'showhn',
  async fetch({ now }) {
    const since = Math.floor((now.getTime() - DAY_MS) / 1000)
    const url =
      'https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&hitsPerPage=1000' +
      `&numericFilters=${encodeURIComponent(`created_at_i>${since}`)}`
    const { hits } = await getJson<{ hits: AlgoliaHit[] }>(url)
    return { items: parseShowHn(hits), failed: [] }
  },
}
