import { cn } from '@/lib/utils'

interface NumberedDotProps {
  /** The number (or short string) shown inside the dot */
  value: string | number
  /** Solid fill vs outline style */
  variant?: 'outline' | 'solid' | 'accent'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeMap = {
  sm: 'h-6 w-6 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
}

/**
 * NumberedDot — a circular list marker with a number nested inside.
 * Used across the site for ordered lists, process steps, and values.
 */
export function NumberedDot({
  value,
  variant = 'outline',
  size = 'md',
  className,
}: NumberedDotProps) {
  const formatted =
    typeof value === 'number' ? String(value).padStart(2, '0') : value

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-mono tabular-nums tracking-tight select-none',
        variant === 'outline' && 'border border-foreground/30 text-foreground',
        variant === 'solid' &&
          'bg-primary text-primary-foreground border border-primary',
        variant === 'accent' && 'bg-accent text-accent-foreground',
        sizeMap[size],
        className,
      )}
    >
      {formatted}
    </span>
  )
}
