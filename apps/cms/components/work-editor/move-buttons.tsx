import { IconArrowDown, IconArrowUp } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"

export function MoveButtons({
  name,
  index,
  count,
  onMove,
  disabled = false,
}: {
  /** What is being moved, for screen readers. */
  name: string
  index: number
  count: number
  onMove: (offset: -1 | 1) => void
  disabled?: boolean
}) {
  return (
    <span className="flex shrink-0">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={`Move ${name} up`}
        disabled={disabled || index === 0}
        onClick={() => onMove(-1)}
      >
        <IconArrowUp className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={`Move ${name} down`}
        disabled={disabled || index === count - 1}
        onClick={() => onMove(1)}
      >
        <IconArrowDown className="h-4 w-4" />
      </Button>
    </span>
  )
}
