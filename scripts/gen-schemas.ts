// Regenerates schemas/*.json from the zod schemas in src/cli/schema.ts.
import { writeFileSync } from 'node:fs'
import { renderSchema, SCHEMA_FILES } from '../src/cli/schema-files.ts'

for (const [file, schema] of SCHEMA_FILES) {
  writeFileSync(file, renderSchema(schema))
  console.log(`wrote ${file}`)
}
