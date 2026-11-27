import assert from 'node:assert/strict'
import { test } from 'node:test'
import { projectName, pullContext } from './context.ts'
import type { NotionBlock, NotionClient } from './notion.ts'

const rt = (text: string) => [{ plain_text: text }]
const para = (id: string, text: string, has_children = false): NotionBlock => ({
  id,
  type: 'paragraph',
  has_children,
  paragraph: { rich_text: rt(text) },
})
const h2 = (id: string, text: string): NotionBlock => ({
  id,
  type: 'heading_2',
  heading_2: { rich_text: rt(text) },
})
const callout = (id: string, emoji: string, text: string): NotionBlock => ({
  id,
  type: 'callout',
  callout: { icon: { emoji }, rich_text: rt(text) },
})
const page = (id: string, title: string): NotionBlock => ({
  id,
  type: 'child_page',
  child_page: { title },
})

function fake(
  tree: Record<string, NotionBlock[]>,
): NotionClient & { reads: string[] } {
  const reads: string[] = []
  return {
    reads,
    async children(id) {
      reads.push(id)
      return tree[id] ?? []
    },
  }
}

test('project names drop the status prefix and the doc-type suffix', () => {
  assert.equal(
    projectName('[已完成] HD EGM Workflow · 产品文档'),
    'HD EGM Workflow',
  )
  assert.equal(
    projectName('hd-demo — Demo 展示站 · 产品文档'),
    'hd-demo — Demo 展示站',
  )
  assert.equal(projectName('提灯计划 · 想法'), '提灯计划')
})

test('reads the four parts of each PRD and skips abandoned ones', async () => {
  const client = fake({
    root: [
      page('p1', '雷达 hd-radar · 产品文档'),
      page('p2', '[已放弃] MailTriage · 产品文档'),
      para('x', 'note'),
    ],
    p1: [
      callout('a', '🎯', '一个只给我自己用的雷达'),
      callout('b', '🧭', 'Node.js 和 TypeScript'),
      { id: 'd0', type: 'divider' },
      h2('h1', '8. 待定问题'),
      para('q', '要不要接 arXiv', true),
      { id: 'd1', type: 'divider' },
      h2('h2', '9. 风险与缓解'),
      para('r', '提示词注入'),
      h2('h3', '10. 里程碑'),
      para('m', 'not a risk'),
    ],
    q: [para('q1', '跑一两周再看')],
  })
  const ctx = await pullContext(
    client,
    'root',
    '关心本地 AI',
    new Date('2026-11-26T15:00:00Z'),
  )
  assert.equal(ctx.projects.length, 1)
  assert.deepEqual(ctx.projects[0], {
    id: 'p1',
    name: '雷达 hd-radar',
    positioning: '一个只给我自己用的雷达',
    stack: 'Node.js 和 TypeScript',
    open_questions: '要不要接 arXiv\n跑一两周再看',
    risks: '提示词注入',
  })
  assert.equal(ctx.interests, '关心本地 AI')
  assert.ok(!client.reads.includes('p2'), 'abandoned page is never read')
})

test('without a 🧭 callout the stack comes from the 技术栈 section, tables included', async () => {
  const client = fake({
    root: [page('p1', 'Old · 产品文档')],
    p1: [
      h2('h', '4. 技术栈'),
      { id: 't', type: 'table', has_children: true, table: {} },
      h2('h2', '5. 数据流'),
    ],
    t: [
      {
        id: 'r1',
        type: 'table_row',
        table_row: { cells: [rt('前端'), rt('Svelte')] },
      },
    ],
  })
  const [p] = (await pullContext(client, 'root', '', new Date())).projects
  assert.equal(p.stack, '前端 | Svelte')
  assert.equal(p.positioning, '')
})

test('a Notion error fails the whole pull, so a partial snapshot is never written', async () => {
  const client: NotionClient = {
    async children(id) {
      if (id === 'p1') throw new Error('Notion API 401: unauthorized')
      return [page('p1', 'A · 产品文档')]
    },
  }
  await assert.rejects(pullContext(client, 'root', '', new Date()), /401/)
})
