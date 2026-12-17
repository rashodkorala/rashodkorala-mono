export function ErrorNote({ title, error }: { title: string; error: unknown }) {
  return (
    <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm break-words">
      <span className="font-medium text-red-500">{title}</span>{" "}
      {error instanceof Error ? error.message : String(error)}
    </p>
  )
}
