import { cn } from '@/lib/utils'

export const BRAND_ORANGE = '#ec6100'

const WRENCH_HEAD =
  'M35.5 8.71A9 9 0 1 1 28.5 8.71L28.5 15A3.5 3.5 0 0 0 35.5 15Z'
const LEAF = 'M32 41C40.5 45 41 53 32 59C23 53 23.5 45 32 41Z'

export function RepairlyMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn('shrink-0', className)}
    >
      <rect width="64" height="64" rx="16" fill={BRAND_ORANGE} />
      <g transform="rotate(45 32 32)" fill="#ffffff">
        <path d={WRENCH_HEAD} />
        <rect x="28.25" y="22" width="7.5" height="22" rx="3.75" />
        <path d={LEAF} />
        <path
          d="M32 45.5V55"
          stroke={BRAND_ORANGE}
          strokeWidth="1.75"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  )
}

export function RepairlyLogo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <RepairlyMark className="size-9 drop-shadow-sm" />
      <span className="font-display text-xl font-extrabold leading-none tracking-tight text-foreground">
        Repair<span className="text-primary">ly</span>
      </span>
    </span>
  )
}
