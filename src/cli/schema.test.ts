import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderSchema, SCHEMA_FILES } from './schema-files.ts'

test('schemas/*.json match the zod schemas (run `pnpm schemas` to regenerate)', () => {
  for (const [file, schema] of SCHEMA_FILES)
    assert.equal(readFileSync(file, 'utf8'), renderSchema(schema), file)
})
