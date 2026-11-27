import { readFileSync } from 'node:fs'
import { CONFIG_FILE } from './paths.ts'
import { SOURCE_IDS, type SourceId } from './items.ts'

export const NEWS_TOPICS = ['BUSINESS', 'TECHNOLOGY', 'WORLD'] as const
export type NewsTopic = (typeof NEWS_TOPICS)[number]

export type RadarConfig = {
  sources: Partial<Record<SourceId, { enabled: boolean }>>
  news_topics: NewsTopic[]
  limits: { show: number; questions: number }
  notion_project_page_id: string
  notify?: boolean
}

export function loadConfig(file = CONFIG_FILE): RadarConfig {
  const c = JSON.parse(readFileSync(file, 'utf8')) as RadarConfig
  const fail = (msg: string) => {
    throw new Error(`${file}: ${msg}`)
  }
  if (typeof c.sources !== 'object' || c.sources === null)
    fail('`sources` must be an object')
  for (const id of Object.keys(c.sources)) {
    if (!SOURCE_IDS.includes(id as SourceId)) fail(`unknown source "${id}"`)
  }
  if (!Array.isArray(c.news_topics)) fail('`news_topics` must be an array')
  for (const t of c.news_topics) {
    if (!NEWS_TOPICS.includes(t)) fail(`unknown news topic "${t}"`)
  }
  if (
    !Number.isInteger(c.limits?.show) ||
    !Number.isInteger(c.limits?.questions)
  ) {
    fail('`limits.show` and `limits.questions` must be integers')
  }
  if (typeof c.notion_project_page_id !== 'string')
    fail('`notion_project_page_id` is required')
  return c
}
