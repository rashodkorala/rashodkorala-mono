import { z } from "zod"

/** What /api/analyze-photo returns for a photo, shared by the route and the photo form. */
export const photoAnalysisSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  location: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
  alt_text: z.string().optional(),
})

export type PhotoAnalysis = z.infer<typeof photoAnalysisSchema>

/** The part of an OpenAI chat completion the route reads. */
export const chatCompletionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })),
})

export const apiErrorSchema = z.object({ error: z.string() })
