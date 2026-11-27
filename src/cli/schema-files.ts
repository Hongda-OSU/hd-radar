import { z } from 'zod'
import { join } from 'node:path'
import { ROOT } from './paths.ts'
import { Day } from './schema.ts'

/** Generated JSON Schema files in `schemas/`; zod in schema.ts is the source. */
export const SCHEMA_FILES: [file: string, schema: z.ZodType][] = [
  [join(ROOT, 'schemas', 'day.schema.json'), Day],
]

export const renderSchema = (schema: z.ZodType) =>
  `${JSON.stringify(z.toJSONSchema(schema), null, 2)}\n`
