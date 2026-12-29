'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { RepairlyLogo } from './logo'

export function Navbar() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <a
          href="#top"
          aria-label="Repairly home"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <RepairlyLogo />
        </a>

        <div className="flex items-center gap-2">
          <a
            href="#diagnose"
            className="hidden rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            Start a diagnosis
          </a>
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="flex size-10 items-center justify-center rounded-full border bg-card text-foreground transition-colors hover:bg-muted"
            aria-label="Toggle dark mode"
          >
            <Sun className="hidden size-[18px] dark:block" aria-hidden="true" />
            <Moon className="size-[18px] dark:hidden" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </header>
  )
}
