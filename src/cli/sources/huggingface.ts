import { getJson } from '../http.ts'
import type { RawItem } from '../items.ts'
import { clip } from '../text.ts'
import { settle, type Source } from './source.ts'

const LIMIT = 10

export type DailyPaper = {
  paper: {
    id: string
    title: string
    summary?: string
    upvotes?: number
    publishedAt?: string
  }
}

export type HfModel = {
  id: string
  likes?: number
  trendingScore?: number
  pipeline_tag?: string
  library_name?: string
  createdAt?: string
}

/** Daily papers by upvotes. */
export function parsePapers(papers: DailyPaper[]): RawItem[] {
  return [...papers]
    .sort((a, b) => (b.paper.upvotes ?? 0) - (a.paper.upvotes ?? 0))
    .slice(0, LIMIT)
    .map(({ paper }) => ({
      source: 'huggingface',
      feed: 'huggingface:papers',
      title: paper.title,
      url: `https://huggingface.co/papers/${paper.id}`,
      summary: clip((paper.summary ?? '').replace(/\s+/g, ' ').trim(), 300),
      published_at: paper.publishedAt ?? null,
      meta: `paper, ${paper.upvotes ?? 0} upvotes`,
    }))
}

/** Trending models, in the API's trending order. */
export function parseModels(models: HfModel[]): RawItem[] {
  return models.slice(0, LIMIT).map((m) => ({
    source: 'huggingface',
    feed: 'huggingface:models',
    title: m.id,
    url: `https://huggingface.co/${m.id}`,
    summary: [m.pipeline_tag, m.library_name].filter(Boolean).join(', '),
    published_at: m.createdAt ?? null,
    meta: `model, ${m.likes ?? 0} likes, trending ${m.trendingScore ?? 0}`,
  }))
}

export const huggingface: Source = {
  id: 'huggingface',
  fetch: () =>
    settle([
      [
        'huggingface:papers',
        async () =>
          parsePapers(await getJson('https://huggingface.co/api/daily_papers')),
      ],
      [
        'huggingface:models',
        async () =>
          parseModels(
            await getJson(
              `https://huggingface.co/api/models?sort=trendingScore&limit=${LIMIT}`,
            ),
          ),
      ],
    ]),
}
