const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 24 * 60 * 60 * 1000],
  ["hour", 60 * 60 * 1000],
  ["minute", 60 * 1000],
]

/** "3 hours ago", which reads the same in every time zone, unlike a clock time rendered on the server. */
export function timeAgo(epochMs: number, nowMs: number = Date.now()): string {
  const elapsedMs = nowMs - epochMs
  const unit = UNITS.find(([, unitMs]) => elapsedMs >= unitMs)
  if (!unit) return "just now"
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.floor(elapsedMs / unit[1]), unit[0])
}
