'use client'

import { useState } from 'react'
import { Check, Wrench } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ToolsChecklist({ tools }: { tools: string[] }) {
  const [have, setHave] = useState<Set<number>>(new Set())
  if (tools.length === 0) return null

  const toggle = (i: number) =>
    setHave((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  return (
    <section aria-labelledby="tools-heading" className="flex flex-col gap-4 rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 id="tools-heading" className="flex items-center gap-2 font-display text-lg font-bold">
          <Wrench className="size-5 text-primary" aria-hidden="true" />
          Tools you&apos;ll need
        </h3>
        <span className="text-sm text-muted-foreground tabular-nums">
          {have.size}/{tools.length} ready
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {tools.map((tool, i) => {
          const checked = have.has(i)
          return (
            <li key={i}>
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition-colors',
                  checked ? 'border-primary/40 bg-accent' : 'bg-background hover:bg-muted',
                )}
              >
                <input type="checkbox" checked={checked} onChange={() => toggle(i)} className="peer sr-only" />
                <span
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
                    checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input',
                  )}
                  aria-hidden="true"
                >
                  {checked && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className={cn('font-medium', checked && 'text-muted-foreground line-through')}>{tool}</span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
