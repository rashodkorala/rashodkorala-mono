/**
 * The portfolio's origin. PORTFOLIO_URL wins (set it to http://localhost:3002 to work against
 * a local portfolio); otherwise it's taken from PORTFOLIO_REVALIDATE_URL.
 */
export function portfolioOrigin(): string | null {
  const raw = process.env.PORTFOLIO_URL?.trim() || process.env.PORTFOLIO_REVALIDATE_URL?.trim()
  if (!raw) return null
  try {
    return new URL(raw).origin
  } catch {
    return null
  }
}
