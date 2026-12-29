'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Copy, ListChecks, PhoneCall, RotateCcw, ThumbsUp } from 'lucide-react'
import type { RepairResult } from '@/lib/repairly'
import { buildReport, nonEmpty } from '@/lib/report'
import { cn } from '@/lib/utils'
import { SafetyBanner } from './safety-banner'
import { ToolsChecklist } from './tools-checklist'

const reveal = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
}

type Props = { data: RepairResult; onNew: () => void }

export function ResultDashboard({ data, onNew }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  const warnings = nonEmpty(data.safety_warnings)
  const tools = nonEmpty(data.tools)
  const steps = nonEmpty(data.steps)
  const proRecommended = data.seek_professional === true
  const confidence = Math.round(Math.max(0, Math.min(1, data.confidence)) * 100)

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(buildReport(data))
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    setTimeout(() => setCopyState('idle'), 2500)
  }

  return (
    <motion.article
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
      aria-label="Your repair result"
      className="flex flex-col gap-5"
    >
      <motion.header
        variants={reveal}
        className="flex flex-col gap-4 rounded-3xl border bg-card p-5 shadow-soft sm:p-7"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-bold tracking-wide uppercase',
              proRecommended
                ? 'border-destructive/40 bg-destructive/15 text-destructive'
                : 'border-success/30 bg-success/15 text-success',
            )}
          >
            {proRecommended ? 'Seek professional' : 'DIY friendly'}
          </span>
          <span className="rounded-full border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground tabular-nums">
            {confidence}% confidence
          </span>
        </div>

        <h2 className="font-display text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl">
          {data.likely_issue}
        </h2>

        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${confidence}%` }} />
          </div>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">{confidence}% confident</span>
        </div>
      </motion.header>

      <motion.div variants={reveal}>
        <SafetyBanner danger={proRecommended} warnings={warnings} actions={[]} ppe={[]} />
      </motion.div>

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-5">
          {steps.length > 0 && (
            <motion.section
              variants={reveal}
              aria-labelledby="steps-heading"
              className="flex flex-col gap-4 rounded-3xl border bg-card p-5 shadow-soft sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 id="steps-heading" className="flex items-center gap-2 font-display text-lg font-bold">
                  <ListChecks className="size-5 text-primary" aria-hidden="true" />
                  Repair steps
                </h3>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {steps.length} {steps.length === 1 ? 'step' : 'steps'}
                </span>
              </div>
              <ol className="flex flex-col gap-3">
                {steps.map((step, i) => (
                  <li key={`${i}-${step}`} className="flex items-start gap-3">
                    <span
                      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground tabular-nums"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-sm leading-relaxed text-pretty">{step}</span>
                  </li>
                ))}
              </ol>
            </motion.section>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <motion.div variants={reveal}>
            <ToolsChecklist tools={tools} />
          </motion.div>

          <motion.section
            variants={reveal}
            aria-labelledby="pro-heading"
            className={cn(
              'flex flex-col gap-3 rounded-3xl border p-5 sm:p-6',
              proRecommended ? 'border-primary/40 bg-accent' : 'bg-card shadow-soft',
            )}
          >
            <span
              className={cn(
                'flex size-10 items-center justify-center rounded-xl',
                proRecommended ? 'bg-primary text-primary-foreground' : 'bg-success/15 text-success',
              )}
            >
              {proRecommended ? (
                <PhoneCall className="size-5" aria-hidden="true" />
              ) : (
                <ThumbsUp className="size-5" aria-hidden="true" />
              )}
            </span>
            <h3 id="pro-heading" className={cn('font-display text-lg font-bold', proRecommended && 'text-accent-foreground')}>
              {proRecommended ? 'Call a professional' : 'You can likely do this yourself'}
            </h3>
            <p className="text-sm leading-relaxed text-pretty">
              {proRecommended
                ? 'This job carries enough risk that a qualified technician should handle it.'
                : 'Follow the safety warnings above. If anything looks different from what’s described, stop and get help.'}
            </p>
          </motion.section>
        </div>
      </div>

      <motion.div variants={reveal} className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={copyReport}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border bg-card px-5 text-sm font-semibold shadow-soft transition-colors hover:bg-muted"
        >
          {copyState === 'copied' ? (
            <Check className="size-4 text-success" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed — try again' : 'Copy report'}
        </button>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:brightness-105"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          New diagnosis
        </button>
        <span className="sr-only" aria-live="polite">
          {copyState === 'copied' ? 'Report copied to clipboard' : copyState === 'failed' ? 'Could not copy the report' : ''}
        </span>
      </motion.div>
    </motion.article>
  )
}
