import Parser from 'rss-parser'
import { withinLastDay } from '../date.ts'
import { getText } from '../http.ts'
import type { RawItem } from '../items.ts'
import { clip, htmlToText } from '../text.ts'
import type { Source } from './source.ts'

const FEED = 'https://www.producthunt.com/feed'
const parser = new Parser<object, { published?: string }>({
  customFields: { item: ['published'] },
})

/** Everything published in the last 24 hours, in feed order. */
export async function parseProductHunt(
  xml: string,
  now: Date,
): Promise<RawItem[]> {
  const feed = await parser.parseString(xml)
  return feed.items
    .filter(
      (it) =>
        it.title && it.link && withinLastDay(it.published ?? it.isoDate, now),
    )
    .map((it) => ({
      source: 'producthunt',
      feed: 'producthunt',
      title: it.title!,
      url: it.link!,
      // The content is "<p>tagline</p><p>Discussion | Link</p>"; keep the tagline.
      summary: clip(
        htmlToText(it.content ?? '').replace(
          /\s*Discussion\s*\|\s*Link\s*$/,
          '',
        ),
        300,
      ),
      published_at: it.published ?? it.isoDate ?? null,
      meta: 'product launch',
    }))
}

export const producthunt: Source = {
  id: 'producthunt',
  fetch: async ({ now }) => ({
    items: await parseProductHunt(await getText(FEED), now),
    failed: [],
  }),
}
