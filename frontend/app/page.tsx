import { Navbar } from '@/components/repairly/navbar'
import { Hero } from '@/components/repairly/hero'
import { HowItWorks } from '@/components/repairly/how-it-works'
import { RepairlyApp } from '@/components/repairly/repairly-app'

export default function Page() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <section id="diagnose" aria-labelledby="diagnose-heading" className="scroll-mt-16">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-16 sm:px-6 lg:py-24">
            <div className="flex flex-col gap-3">
              <h2 id="diagnose-heading" className="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                Start your diagnosis
              </h2>
              <p className="max-w-2xl leading-relaxed text-pretty text-muted-foreground">
                The more detail you give — what it is, what it&apos;s doing, when it started — the better the plan.
              </p>
            </div>
            <RepairlyApp />
          </div>
        </section>
      </main>
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
          <p>Repairly gives guidance, not a guarantee. When in doubt, call a professional.</p>
          <p>Powered by Gemma 4</p>
        </div>
      </footer>
    </>
  )
}
