import { z } from 'zod'
import { SOURCE_IDS } from './items.ts'

// Field names follow PRD §7 exactly. Types are inferred from these schemas.

export const SECTIONS = ['proj', 'tech', 'paper', 'news'] as const
export const ONE_LINER_MAX = 60

const nonEmpty = z.string().trim().min(1)

export const Threads = z.strictObject({
  search: nonEmpty,
  youtube: nonEmpty,
  prompt: nonEmpty,
})

export const Related = z.strictObject({
  project_id: nonEmpty,
  project_name: nonEmpty,
  reason: nonEmpty,
})

export const Card = z
  .strictObject({
    id: nonEmpty,
    section: z.enum(SECTIONS),
    score: z.int().min(1).max(5),
    source: z.enum(SOURCE_IDS),
    title: nonEmpty,
    url: nonEmpty,
    one_liner: nonEmpty.max(ONE_LINER_MAX),
    related: Related.optional(),
    threads: Threads,
  })
  .superRefine((c, ctx) => {
    if (c.section === 'proj' && !c.related) {
      ctx.addIssue({ code: 'custom', message: 'proj cards need `related`' })
    }
    if ((c.section === 'tech' || c.section === 'news') && c.related) {
      ctx.addIssue({
        code: 'custom',
        message: `${c.section} cards have no \`related\``,
      })
    }
  })

export const Question = z.strictObject({
  id: nonEmpty,
  question: nonEmpty,
  why_now: nonEmpty,
  card_ids: z.array(nonEmpty).min(1),
  related: Related.optional(),
  threads: Threads,
})

export const Day = z.strictObject({
  date: z.iso.date(),
  generated_at: z.iso.datetime({ offset: true }),
  sources_ok: z.array(z.enum(SOURCE_IDS)),
  sources_failed: z.array(nonEmpty),
  source_stats: z.partialRecord(
    z.enum(SOURCE_IDS),
    z.strictObject({ fetched: z.int().min(0), carded: z.int().min(0) }),
  ),
  not_generated: z.int().min(0),
  context_date: z.iso.date().nullable(),
  cards: z.array(Card),
  questions: z.array(Question),
})

export const Project = z.strictObject({
  id: nonEmpty,
  name: nonEmpty,
  positioning: z.string(),
  stack: z.string(),
  open_questions: z.string(),
  risks: z.string(),
})

export const Context = z.strictObject({
  generated_at: z.iso.datetime({ offset: true }),
  projects: z.array(Project),
  interests: z.string(),
})

export type Section = (typeof SECTIONS)[number]
export type CardT = z.infer<typeof Card>
export type QuestionT = z.infer<typeof Question>
export type DayT = z.infer<typeof Day>
export type ProjectT = z.infer<typeof Project>
export type ContextT = z.infer<typeof Context>

// ---- What `claude -p` returns. The program adds ids, url, source and
// project_name, so the AI never writes a URL or an unknown project. ----

// The AI names a project by its label; opaque Notion ids were easy to mix up.
const aiRelated = (labels: [string, ...string[]]) =>
  z.strictObject({ project_name: z.enum(labels), reason: nonEmpty })

export function aiCardsSchema(projectLabels: string[]) {
  const withProjects = projectLabels.length > 0
  return z.strictObject({
    cards: z.array(
      z.strictObject({
        n: z.int(),
        // Without project context there is nothing to relate to.
        section: withProjects
          ? z.enum(SECTIONS)
          : z.enum(['tech', 'paper', 'news']),
        score: z.int().min(1).max(5),
        title: nonEmpty,
        one_liner: nonEmpty.max(ONE_LINER_MAX),
        ...(withProjects
          ? {
              related: aiRelated(
                projectLabels as [string, ...string[]],
              ).optional(),
            }
          : {}),
        threads: Threads,
      }),
    ),
  })
}

export function aiQuestionsSchema(
  projectLabels: string[],
  cardIds: [string, ...string[]],
  max: number,
) {
  return z.strictObject({
    questions: z
      .array(
        z.strictObject({
          question: nonEmpty,
          why_now: nonEmpty,
          card_ids: z.array(z.enum(cardIds)).min(1),
          ...(projectLabels.length > 0
            ? {
                related: aiRelated(
                  projectLabels as [string, ...string[]],
                ).optional(),
              }
            : {}),
          threads: Threads,
        }),
      )
      .max(max),
  })
}

/** JSON Schema for `claude -p --json-schema`, which rejects the `$schema` key. */
export function toCliSchema(schema: z.ZodType): object {
  const { $schema: _, ...rest } = z.toJSONSchema(schema) as Record<
    string,
    unknown
  >
  return rest
}
