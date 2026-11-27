import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { readSeen } from './seen.ts'

test('only URLs from the last 30 days count as seen', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'radar-seen-')), 'seen.json')
  writeFileSync(
    file,
    JSON.stringify({
      'https://old': '2026-10-26',
      'https://recent': '2026-10-28',
    }),
  )
  assert.deepEqual([...readSeen('2026-11-26', file)], ['https://recent'])
})

test('a missing file means nothing is seen', () => {
  assert.equal(readSeen('2026-11-26', '/nonexistent/seen.json').size, 0)
})
