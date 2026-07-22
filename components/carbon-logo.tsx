import { cn } from '@/lib/utils'

export function CarbonMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="7"
        className="fill-primary"
      />
      {/* stylized carbon "C" cut from the mark */}
      <path
        d="M22 11.2a6.6 6.6 0 1 0 0 9.6"
        stroke="currentColor"
        className="stroke-primary-foreground"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="22" cy="16" r="1.9" className="fill-accent" />
    </svg>
  )
}

export function CarbonLogo({
  className,
  markClassName,
}: {
  className?: string
  markClassName?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <CarbonMark className={cn('h-7 w-7', markClassName)} />
      <span className="text-[15px] font-semibold tracking-tight text-foreground">
        Carbon Weave
        <span className="hidden text-muted-foreground sm:inline">
          {' '}
          Effect Landing Page
        </span>
      </span>
    </span>
  )
}
