'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'
import { ArrowDown, ShieldCheck } from 'lucide-react'

const ease = [0.22, 1, 0.36, 1] as const

export function Hero() {
  return (
    <section id="top" className="mx-auto w-full max-w-6xl px-4 pt-10 pb-16 sm:px-6 md:pt-16 lg:pb-24">
      <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:gap-14">
        <div className="flex flex-1 flex-col gap-6">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground"
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            Safety-first repair plans, powered by Gemma 4
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease }}
            className="font-display text-5xl leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl"
          >
            Fix it, <span className="text-primary">don&apos;t bin it.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease }}
            className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground"
          >
            Tell Repairly what broke and snap a photo. You&apos;ll get the safety checks first, then the tools,
            time and cost in rupees — so you know whether to fix it yourself or call a pro.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease }}
          >
            <a
              href="#diagnose"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Diagnose my repair
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1, ease }}
          className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-muted shadow-lift lg:max-w-[520px] lg:flex-1"
        >
          <Image
            src="/images/hero-workbench.png"
            alt="A workbench with an opened ceiling fan motor, screwdrivers and spare parts laid out neatly"
            fill
            priority
            sizes="(min-width: 1024px) 520px, 100vw"
            className="object-cover"
          />
        </motion.div>
      </div>
    </section>
  )
}
