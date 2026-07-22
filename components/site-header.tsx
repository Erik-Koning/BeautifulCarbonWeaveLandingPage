'use client'

import { useState } from 'react'
import { Moon, Sun, SunDim } from 'lucide-react'
import { CarbonLogo } from '@/components/carbon-logo'
import { type WeaveMode } from '@/components/carbon-weave'
import { pages, type PageKey } from '@/components/hero-pages'
import { cn } from '@/lib/utils'

interface SiteHeaderProps {
  currentKey: PageKey
  onSelect: (key: PageKey) => void
  mode: WeaveMode
  onModeChange: (mode: WeaveMode) => void
}

const displayModes: { key: WeaveMode; label: string; icon: typeof Sun }[] = [
  { key: 'light', label: 'Standard contrast', icon: Sun },
  { key: 'calm', label: 'Soft contrast', icon: SunDim },
  { key: 'dark', label: 'Dark', icon: Moon },
]

function ModeToggle({
  mode,
  onModeChange,
}: {
  mode: WeaveMode
  onModeChange: (mode: WeaveMode) => void
}) {
  return (
    <div
      aria-label="Display mode"
      className="flex items-center gap-0.5 rounded-full border border-border/60 bg-background/40 p-0.5"
    >
      {displayModes.map((m) => (
        <button
          key={m.key}
          type="button"
          onClick={() => onModeChange(m.key)}
          aria-pressed={mode === m.key}
          aria-label={m.label}
          title={m.label}
          className={cn(
            'flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors',
            mode === m.key
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <m.icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  )
}

export function SiteHeader({
  currentKey,
  onSelect,
  mode,
  onModeChange,
}: SiteHeaderProps) {
  const [open, setOpen] = useState(false)

  return (
    <header className="nav-load fixed inset-x-0 top-0 z-50 border-b border-border/40 bg-background/80 supports-[backdrop-filter]:bg-background/35 supports-[backdrop-filter]:backdrop-blur-[6px] supports-[backdrop-filter]:backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <button
          type="button"
          onClick={() => onSelect('home')}
          onMouseEnter={() => onSelect('home')}
          className="cursor-pointer focus:outline-none"
          aria-label="Carbon Weave Effect Landing Page home"
        >
          <CarbonLogo />
        </button>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {pages.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              onMouseEnter={() => onSelect(item.key)}
              aria-current={currentKey === item.key ? 'page' : undefined}
              className={cn(
                'relative cursor-pointer text-sm transition-colors hover:text-foreground',
                currentKey === item.key
                  ? 'text-foreground'
                  : 'text-muted-foreground',
              )}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -bottom-1 left-0 h-px bg-accent transition-all duration-300',
                  currentKey === item.key ? 'w-full' : 'w-0',
                )}
              />
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <ModeToggle mode={mode} onModeChange={onModeChange} />
          <a
            href="mailto:CarbonWeaveEffect.TechSupport@scotiabank.com"
            className="hidden items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
          >
            Start a project
            <span aria-hidden="true">→</span>
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border md:hidden"
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <span className="sr-only">Menu</span>
            <div className="flex flex-col gap-1">
              <span
                className={cn(
                  'block h-px w-4 bg-foreground transition-transform',
                  open && 'translate-y-[3px] rotate-45',
                )}
              />
              <span
                className={cn(
                  'block h-px w-4 bg-foreground transition-transform',
                  open && '-translate-y-[3px] -rotate-45',
                )}
              />
            </div>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border/40 bg-background/80 backdrop-blur-lg md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col px-5 py-2" aria-label="Mobile">
            {pages.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelect(item.key)
                  setOpen(false)
                }}
                aria-current={currentKey === item.key ? 'page' : undefined}
                className={cn(
                  'cursor-pointer border-b border-border/60 py-3 text-left text-sm last:border-0',
                  currentKey === item.key
                    ? 'text-foreground'
                    : 'text-muted-foreground',
                )}
              >
                {item.label}
              </button>
            ))}
            <a
              href="mailto:CarbonWeaveEffect.TechSupport@scotiabank.com"
              onClick={() => setOpen(false)}
              className="mt-3 mb-2 inline-flex items-center justify-center rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
            >
              Start a project →
            </a>
          </nav>
        </div>
      )}
    </header>
  )
}
