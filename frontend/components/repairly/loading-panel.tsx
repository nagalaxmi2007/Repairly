'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const STAGES = [
  { label: 'Sending your details', startsAt: 0 },
  { label: 'Looking closely at the problem', startsAt: 5 },
  { label: 'Checking safety risks', startsAt: 30 },
  { label: 'Working out tools, time and cost', startsAt: 70 },
  { label: 'Writing your repair plan', startsAt: 120 },
]

function formatElapsed(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function LoadingPanel({ startedAt, onCancel }: { startedAt: number; onCancel: () => void }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const tick = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [startedAt])

  const active = STAGES.reduce((acc, stage, i) => (elapsed >= stage.startsAt ? i : acc), 0)

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label="Diagnosis in progress"
      aria-busy="true"
      className="flex flex-col gap-6 rounded-3xl border bg-card p-5 shadow-lift sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-2xl font-bold">Diagnosing your repair</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Gemma 4 is working through it. This can take up to 3 minutes — keep this page open.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end">
          <span className="text-xs font-medium text-muted-foreground">Elapsed</span>
          <span className="font-display text-2xl font-bold tabular-nums" aria-live="off">
            {formatElapsed(elapsed)}
          </span>
        </div>
      </div>

      <ol className="flex flex-col gap-1">
        {STAGES.map((stage, i) => {
          const done = i < active
          const current = i === active
          return (
            <li
              key={stage.label}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                current && 'bg-accent',
              )}
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border-2',
                  done && 'border-primary bg-primary text-primary-foreground',
                  current && 'border-primary text-primary',
                  !done && !current && 'border-border text-muted-foreground',
                )}
              >
                {done ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : current ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                )}
              </span>
              <span
                className={cn(
                  'text-sm',
                  current ? 'font-semibold text-accent-foreground' : done ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {stage.label}
              </span>
            </li>
          )
        })}
      </ol>

      <p role="status" className="sr-only">
        {STAGES[active].label}
      </p>

      <button
        type="button"
        onClick={onCancel}
        className="h-11 self-start rounded-full border px-5 text-sm font-semibold transition-colors hover:bg-muted"
      >
        Cancel
      </button>
    </motion.section>
  )
}
