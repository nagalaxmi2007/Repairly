'use client'

import { motion } from 'framer-motion'
import { MessageSquareText, ScanSearch, ShieldCheck } from 'lucide-react'

const STEPS = [
  {
    icon: MessageSquareText,
    title: 'Describe',
    body: 'Say what’s wrong in your own words, in any language. A photo helps but isn’t required.',
  },
  {
    icon: ScanSearch,
    title: 'Diagnose',
    body: 'Gemma 4 identifies the item, works out the likely fault and rates how risky the job is.',
  },
  {
    icon: ShieldCheck,
    title: 'Repair safely',
    body: 'Get warnings and protective gear first, then the tools, time and cost — or a clear “call a pro”.',
  },
]

export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="border-y bg-card/60">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-16 sm:px-6 lg:py-20">
        <h2 id="how-heading" className="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-4 rounded-2xl border bg-card p-6 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-display text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
              </div>
              <h3 className="font-display text-xl font-bold">{step.title}</h3>
              <p className="leading-relaxed text-muted-foreground">{step.body}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}
