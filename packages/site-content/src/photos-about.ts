import * as z from "zod/mini"
import { requiredText } from "./fields.ts"

/** The words on photos.rashodkorala.com/about (`page_content`, page `photos-about`). */
export const photosAboutSchema = z.object({
  heading: requiredText("The page needs a heading"),
  /** A blank line starts a new paragraph. */
  intro: requiredText("Write an introduction"),
  approachHeading: requiredText("The Expertise section needs a heading"),
  approach: z.array(
    z.object({
      title: requiredText("Give every kind of photography a name"),
      text: requiredText("Describe every kind of photography"),
    }),
  ),
  connectHeading: requiredText("The Connect section needs a heading"),
  connectText: requiredText("Write something for the Connect section"),
})

export type PhotosAbout = z.infer<typeof photosAboutSchema>

export const paragraphs = (text: string): string[] =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
