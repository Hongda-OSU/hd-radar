import Parser from 'rss-parser'
import type { NewsTopic } from '../config.ts'
import { getText } from '../http.ts'
import type { RawItem } from '../items.ts'
import { settle, type Source } from './source.ts'

const LIMIT = 10
const parser = new Parser<object, { source?: string | { _: string } }>({
  customFields: { item: ['source'] },
})

export const topicUrl = (topic: NewsTopic) =>
  `https://news.google.com/rss/headlines/section/topic/${topic}?hl=en-US&gl=US&ceid=US:en`

/**
 * Keeps the feed's own order. Links are Google redirect URLs and are kept
 * as-is (PRD §5), so they never merge with the same story from elsewhere.
 */
export async function parseGoogleNews(
  xml: string,
  topic: NewsTopic,
): Promise<RawItem[]> {
  const feed = await parser.parseString(xml)
  return feed.items
    .filter((it) => it.title && it.link)
    .slice(0, LIMIT)
    .map((it) => {
      const publisher =
        typeof it.source === 'string' ? it.source : (it.source?._ ?? '')
      return {
        source: 'googlenews',
        feed: `googlenews:${topic}`,
        title: it.title!,
        url: it.link!,
        summary: '',
        published_at: it.isoDate ?? null,
        meta: [topic, publisher].filter(Boolean).join(' · '),
      }
    })
}

export const googlenews: Source = {
  id: 'googlenews',
  fetch: ({ config }) =>
    settle(
      config.news_topics.map((topic) => [
        `googlenews:${topic}`,
        async () => parseGoogleNews(await getText(topicUrl(topic)), topic),
      ]),
    ),
}
