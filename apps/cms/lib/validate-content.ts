import type { ZodMiniType } from "zod/mini"

/** The content as the sites expect it, or an error that says what to fix. */
export function validateContent<T>(schema: ZodMiniType<T>, content: unknown): T {
  const result = schema.safeParse(content)
  if (!result.success) throw new Error(result.error.issues[0].message)
  return result.data
}
