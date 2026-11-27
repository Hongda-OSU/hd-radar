import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseGoogleNews } from './googlenews.ts'
import { parseHnItem } from './hackernews.ts'
import { parseModels, parsePapers } from './huggingface.ts'
import { parseProductHunt } from './producthunt.ts'
import { parseShowHn } from './showhn.ts'

test('HN: items without a link use the discussion page; dead items are dropped', () => {
  const ask = parseHnItem({
    id: 7,
    title: 'Ask HN: x?',
    text: '<p>Why &amp; how</p>',
    score: 3,
    time: 0,
  })
  assert.equal(ask?.url, 'https://news.ycombinator.com/item?id=7')
  assert.equal(ask?.summary, 'Why & how')
  assert.equal(parseHnItem({ id: 8, title: 'gone', dead: true }), null)
  assert.equal(parseHnItem(null), null)
})

test('Show HN: top 10 by points', () => {
  const hits = Array.from({ length: 12 }, (_, i) => ({
    objectID: String(i),
    title: `Show HN: ${i}`,
    points: i,
  }))
  const items = parseShowHn(hits)
  assert.equal(items.length, 10)
  assert.equal(items[0].title, 'Show HN: 11')
  assert.equal(items[0].url, 'https://news.ycombinator.com/item?id=11')
})

test('Google News: keeps feed order, redirect links as-is, publisher in meta', async () => {
  const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>
    <item><title>First &amp; foremost</title><link>https://news.google.com/rss/articles/A?oc=5</link>
      <pubDate>Wed, 26 Nov 2026 17:03:31 GMT</pubDate><source url="https://nyt.com">The New York Times</source></item>
    <item><title>Second</title><link>https://news.google.com/rss/articles/B?oc=5</link></item>
  </channel></rss>`
  const items = await parseGoogleNews(xml, 'WORLD')
  assert.deepEqual(
    items.map((i) => [i.feed, i.title, i.url]),
    [
      [
        'googlenews:WORLD',
        'First & foremost',
        'https://news.google.com/rss/articles/A?oc=5',
      ],
      [
        'googlenews:WORLD',
        'Second',
        'https://news.google.com/rss/articles/B?oc=5',
      ],
    ],
  )
  assert.equal(items[0].meta, 'WORLD · The New York Times')
  assert.equal(items[0].published_at, '2026-11-26T17:03:31.000Z')
})

test('Product Hunt: only the last 24 hours, tagline as summary', async () => {
  const entry = (title: string, published: string) => `<entry>
    <published>${published}</published>
    <link rel="alternate" type="text/html" href="https://www.producthunt.com/products/${title}"/>
    <title>${title}</title>
    <content type="html">&lt;p&gt; search inside anything &lt;/p&gt;&lt;p&gt;&lt;a href="x"&gt;Discussion&lt;/a&gt; | &lt;a href="y"&gt;Link&lt;/a&gt;&lt;/p&gt;</content>
  </entry>`
  const xml = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>PH</title>
    ${entry('fresh', '2026-11-25T15:54:50-08:00')}${entry('old', '2026-11-03T07:25:43-08:00')}</feed>`
  const items = await parseProductHunt(xml, new Date('2026-11-26T12:00:00Z'))
  assert.deepEqual(
    items.map((i) => i.title),
    ['fresh'],
  )
  assert.equal(items[0].url, 'https://www.producthunt.com/products/fresh')
  assert.equal(items[0].summary, 'search inside anything')
})

test('Hugging Face: papers by upvotes, models in API order', () => {
  const papers = parsePapers([
    { paper: { id: '1', title: 'low', upvotes: 1 } },
    { paper: { id: '2', title: 'high', upvotes: 9 } },
  ])
  assert.deepEqual(
    papers.map((p) => [p.title, p.url]),
    [
      ['high', 'https://huggingface.co/papers/2'],
      ['low', 'https://huggingface.co/papers/1'],
    ],
  )
  const models = parseModels([
    { id: 'a/b', pipeline_tag: 'text-generation' },
    { id: 'c/d' },
  ])
  assert.deepEqual(
    models.map((m) => [m.feed, m.url]),
    [
      ['huggingface:models', 'https://huggingface.co/a/b'],
      ['huggingface:models', 'https://huggingface.co/c/d'],
    ],
  )
})
