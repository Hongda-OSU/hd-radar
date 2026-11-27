import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeJsonAtomic } from './fsutil.ts'
import type { NotionBlock, NotionClient } from './notion.ts'
import { CONTEXT_FILE, ROOT } from './paths.ts'
import { Context, type ContextT, type ProjectT } from './schema.ts'
import { clip } from './text.ts'

export const INTERESTS_FILE = join(ROOT, 'interests.md')
const ABANDONED = '[已放弃]'
const LIMITS = { positioning: 500, stack: 400, open_questions: 500, risks: 600 }
const MAX_DEPTH = 2

/** The last `state/context.json` snapshot, or null when there is none (PRD §5). */
export function readContext(file = CONTEXT_FILE): ContextT | null {
  if (!existsSync(file)) return null
  const parsed = Context.safeParse(JSON.parse(readFileSync(file, 'utf8')))
  if (!parsed.success) {
    console.error(
      `warning: ignoring invalid ${file}: ${parsed.error.issues[0]?.message}`,
    )
    return null
  }
  return parsed.data
}

/** `interests.md`, or empty when it is missing (PRD §5). */
export function readInterests(file = INTERESTS_FILE): string {
  return existsSync(file) ? readFileSync(file, 'utf8') : ''
}

/** "[已完成] HD EGM Workflow · 产品文档" → "HD EGM Workflow" (PRD §7.2 example). */
export function projectName(title: string): string {
  return title
    .replace(/^\s*\[[^\]]+\]\s*/, '')
    .replace(/\s*[·—-]\s*(产品文档|项目方案文档|想法)\s*$/, '')
    .trim()
}

const richText = (rt: { plain_text: string }[] | undefined) =>
  (rt ?? []).map((t) => t.plain_text).join('')

function ownText(b: NotionBlock): string {
  if (b.type === 'table_row')
    return (b.table_row?.cells ?? []).map(richText).join(' | ')
  return richText(b[b.type]?.rich_text)
}

async function blockText(
  client: NotionClient,
  b: NotionBlock,
  depth = 0,
): Promise<string> {
  const parts = [ownText(b)]
  if (
    b.has_children &&
    depth < MAX_DEPTH &&
    b.type !== 'child_page' &&
    b.type !== 'child_database'
  ) {
    for (const child of await client.children(b.id))
      parts.push(await blockText(client, child, depth + 1))
  }
  return parts.filter(Boolean).join('\n').trim()
}

const isCallout = (b: NotionBlock, emoji: string) =>
  b.type === 'callout' && b.callout?.icon?.emoji === emoji

/** Blocks after the `heading_2` whose text includes `heading`, up to the next heading_2 or divider. */
function section(blocks: NotionBlock[], heading: string): NotionBlock[] {
  const start = blocks.findIndex(
    (b) => b.type === 'heading_2' && ownText(b).includes(heading),
  )
  if (start < 0) return []
  const out: NotionBlock[] = []
  for (const b of blocks.slice(start + 1)) {
    if (b.type === 'heading_2' || b.type === 'divider') break
    out.push(b)
  }
  return out
}

async function textOf(
  client: NotionClient,
  blocks: NotionBlock[],
): Promise<string> {
  const parts: string[] = []
  for (const b of blocks) parts.push(await blockText(client, b))
  return parts.filter(Boolean).join('\n')
}

/**
 * Reads one PRD: the 🎯 callout, the 🧭 stack callout (or the 技术栈 section),
 * 待定问题 and 风险与缓解 — the four parts PRD §5 names.
 */
async function readProject(
  client: NotionClient,
  page: NotionBlock,
): Promise<ProjectT> {
  const blocks = await client.children(page.id)
  const positioning = blocks.filter((b) => isCallout(b, '🎯'))
  const stackCallout = blocks.filter((b) => isCallout(b, '🧭'))
  return {
    id: page.id,
    name: projectName(page.child_page.title),
    positioning: clip(await textOf(client, positioning), LIMITS.positioning),
    stack: clip(
      await textOf(
        client,
        stackCallout.length ? stackCallout : section(blocks, '技术栈'),
      ),
      LIMITS.stack,
    ),
    open_questions: clip(
      await textOf(client, section(blocks, '待定问题')),
      LIMITS.open_questions,
    ),
    risks: clip(await textOf(client, section(blocks, '风险')), LIMITS.risks),
  }
}

/** Direct child pages of 「HD 的项目计划」, skipping ones marked [已放弃]. */
export async function pullContext(
  client: NotionClient,
  parentPageId: string,
  interests: string,
  now: Date,
): Promise<ContextT> {
  const pages = (await client.children(parentPageId)).filter(
    (b) =>
      b.type === 'child_page' &&
      !String(b.child_page?.title ?? '').includes(ABANDONED),
  )
  const projects: ProjectT[] = []
  for (const page of pages) projects.push(await readProject(client, page))
  return Context.parse({ generated_at: now.toISOString(), projects, interests })
}

export function writeContext(context: ContextT, file = CONTEXT_FILE): void {
  writeJsonAtomic(file, context)
}
