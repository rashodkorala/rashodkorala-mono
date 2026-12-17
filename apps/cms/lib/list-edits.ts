export function moveItem<T>(items: T[], index: number, offset: -1 | 1): T[] {
  const moved = [...items]
  const [item] = moved.splice(index, 1)
  moved.splice(index + offset, 0, item)
  return moved
}

export function replaceItem<T>(items: T[], index: number, item: T): T[] {
  return items.map((current, i) => (i === index ? item : current))
}

export function removeItem<T>(items: T[], index: number): T[] {
  return items.filter((_, i) => i !== index)
}
