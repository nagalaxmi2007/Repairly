import { HardHat, ListChecks, OctagonAlert, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  danger: boolean
  warnings: string[]
  actions: string[]
  ppe: string[]
}

export function SafetyBanner({ danger, warnings, actions, ppe }: Props) {
  if (warnings.length + actions.length + ppe.length === 0) return null
  const Icon = danger ? OctagonAlert : TriangleAlert

  return (
    <section
      aria-labelledby="safety-heading"
      className={cn(
        'flex flex-col gap-5 rounded-3xl border-2 p-5 sm:p-7',
        danger ? 'border-destructive/50 bg-destructive/10' : 'border-warning/60 bg-warning/15',
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            danger ? 'bg-destructive text-destructive-foreground' : 'bg-warning text-foreground dark:text-background',
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col">
          <h3 id="safety-heading" className="font-display text-xl font-bold">
            {danger ? 'Stop — read this first' : 'Before you start'}
          </h3>
          <p className="text-sm text-muted-foreground">Safety comes before any repair step.</p>
        </div>
      </div>

      {warnings.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {warnings.map((w, i) => (
            <li key={i} className="flex gap-3 leading-relaxed font-medium">
              <TriangleAlert
                className={cn('mt-1 size-4 shrink-0', danger ? 'text-destructive' : 'text-warning-foreground')}
                aria-hidden="true"
              />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}

      {(actions.length > 0 || ppe.length > 0) && (
        <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
          {actions.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <ListChecks className="size-4 text-primary" aria-hidden="true" />
                Do this now
              </h4>
              <ol className="flex flex-col gap-2.5">
                {actions.map((a, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-relaxed">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{a}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {ppe.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <HardHat className="size-4 text-primary" aria-hidden="true" />
                Protective gear
              </h4>
              <ul className="flex flex-wrap gap-2">
                {ppe.map((p, i) => (
                  <li key={i} className="rounded-full border bg-background px-3 py-1.5 text-sm font-medium">
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
