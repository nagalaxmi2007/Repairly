function humanize(key: string) {
  const s = key.replace(/[_-]+/g, ' ').trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.every(isEmptyValue)
  if (typeof value === 'object') return Object.values(value as object).every(isEmptyValue)
  return false
}

function Value({ value }: { value: unknown }) {
  if (typeof value === 'boolean') return <span>{value ? 'Yes' : 'No'}</span>
  if (typeof value === 'number' || typeof value === 'string') {
    return <span className="leading-relaxed text-pretty">{String(value)}</span>
  }
  if (Array.isArray(value)) {
    const items = value.filter((v) => !isEmptyValue(v))
    if (items.every((v) => typeof v !== 'object')) {
      return (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {items.map((v, i) => (
            <li key={i} className="leading-relaxed">
              {typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}
            </li>
          ))}
        </ul>
      )
    }
    return (
      <div className="flex flex-col gap-2">
        {items.map((v, i) => (
          <div key={i} className="rounded-md border bg-background p-3">
            <Value value={v} />
          </div>
        ))}
      </div>
    )
  }
  if (value && typeof value === 'object') {
    return (
      <dl className="flex flex-col gap-2">
        {Object.entries(value as Record<string, unknown>)
          .filter(([, v]) => !isEmptyValue(v))
          .map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <dt className="text-xs font-medium text-muted-foreground">{humanize(k)}</dt>
              <dd className="text-sm">
                <Value value={v} />
              </dd>
            </div>
          ))}
      </dl>
    )
  }
  return null
}

export function MoreDetails({ entries }: { entries: [string, unknown][] }) {
  if (entries.length === 0) return null
  return (
    <details className="group rounded-xl border bg-muted/40">
      <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold marker:hidden">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block transition-transform group-open:rotate-90" aria-hidden="true">
            {'›'}
          </span>
          More details
        </span>
      </summary>
      <dl className="flex flex-col gap-4 border-t px-4 py-4">
        {entries.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-1">
            <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{humanize(k)}</dt>
            <dd className="text-sm">
              <Value value={v} />
            </dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
