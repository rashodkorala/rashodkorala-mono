import * as z from "zod/mini"

export const requiredText = (message: string) => z.string().check(z.trim(), z.minLength(1, message))

/** Empty when there is nothing to show. */
export const optionalText = z.string().check(z.trim())

/** A web address, so a saved link can never run a script. */
export const webUrl = (message: string) =>
  z.string().check(
    z.trim(),
    z.refine((value) => /^https?:\/\//i.test(value) && URL.canParse(value), message),
  )

/** A web address, or a path on the same site such as /projects/moov. */
export const webUrlOrPath = (message: string) =>
  z.string().check(
    z.trim(),
    z.refine((value) => /^\/(?![/\\])/.test(value) || (/^https?:\/\//i.test(value) && URL.canParse(value)), message),
  )
