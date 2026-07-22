'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Live tuning for the CarbonWeave shader. The panel mutates WEAVE_TUNING in
 * place and the weave's render loop reads it every frame — no re-renders, no
 * shader recompiles.
 */

export const WEAVE_DEFAULTS = {
  // general (all modes)
  cell: 30, // weave cell size, css px
  radius: 0.26, // warp/influence radius, fraction of viewport min side
  lift: 1, // protrusion multiplier
  color: 1, // colour reveal multiplier (light modes)
  // dark mode — glow
  ambient: 0.065, // resting weave visibility
  seamStr: 0.55, // seam glow strength
  seamTint: 0.25, // 0 = pure white seams, 1 = full iridescence
  spreadR: 1.55, // glow influence radius, × warp radius
  haloStr: 0.09, // circular cursor glow strength
  haloRad: 0.85, // circular cursor glow radius, × warp radius
  // dark mode — streaks
  rayStr: 0.34, // streak brightness
  rayFade: 0.18, // per-step fade; lower = longer streaks
  raySpread: 1, // feather/blur cone width
  rayJitter: 0.2, // direction wobble
  rayLean: 0.25, // outward lean away from cursor
}

export type WeaveTuning = typeof WEAVE_DEFAULTS

export const WEAVE_TUNING: WeaveTuning = { ...WEAVE_DEFAULTS }

type SliderDef = {
  key: keyof WeaveTuning
  label: string
  min: number
  max: number
  step: number
}

const GROUPS: { title: string; items: SliderDef[] }[] = [
  {
    title: 'General',
    items: [
      { key: 'cell', label: 'Cell size', min: 16, max: 56, step: 1 },
      { key: 'radius', label: 'Warp radius', min: 0.12, max: 0.5, step: 0.01 },
      { key: 'lift', label: 'Protrusion', min: 0, max: 2, step: 0.05 },
      { key: 'color', label: 'Colour reveal', min: 0, max: 1.5, step: 0.05 },
    ],
  },
  {
    title: 'Dark · glow',
    items: [
      { key: 'ambient', label: 'Weave brightness', min: 0, max: 0.2, step: 0.005 },
      { key: 'seamStr', label: 'Seam glow', min: 0, max: 1.5, step: 0.05 },
      { key: 'seamTint', label: 'Seam colour tint', min: 0, max: 1, step: 0.05 },
      { key: 'spreadR', label: 'Glow spread', min: 0.6, max: 2.5, step: 0.05 },
      { key: 'haloStr', label: 'Halo strength', min: 0, max: 0.3, step: 0.005 },
      { key: 'haloRad', label: 'Halo radius', min: 0.3, max: 1.8, step: 0.05 },
    ],
  },
  {
    title: 'Dark · streaks',
    items: [
      { key: 'rayStr', label: 'Streak brightness', min: 0, max: 1.2, step: 0.02 },
      { key: 'rayFade', label: 'Streak fade', min: 0.06, max: 0.4, step: 0.01 },
      { key: 'raySpread', label: 'Streak blur', min: 0, max: 2.5, step: 0.05 },
      { key: 'rayJitter', label: 'Streak wobble', min: 0, max: 0.8, step: 0.02 },
      { key: 'rayLean', label: 'Streak lean', min: 0, max: 0.8, step: 0.02 },
    ],
  },
]

function fmt(v: number, step: number) {
  const decimals = step >= 1 ? 0 : step >= 0.05 ? 2 : 3
  return v.toFixed(decimals)
}

export function WeaveTuningPanel() {
  const [values, setValues] = useState<WeaveTuning>({ ...WEAVE_TUNING })
  const [open, setOpen] = useState(true)

  const set = (key: keyof WeaveTuning, v: number) => {
    WEAVE_TUNING[key] = v
    setValues((s) => ({ ...s, [key]: v }))
  }
  const reset = () => {
    Object.assign(WEAVE_TUNING, WEAVE_DEFAULTS)
    setValues({ ...WEAVE_DEFAULTS })
  }

  return (
    <div className="fixed right-4 bottom-4 z-[60] w-72 overflow-hidden rounded-xl border border-border/60 bg-card/85 text-card-foreground shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <span className="text-xs font-semibold tracking-wide uppercase">
          Weave tuning
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="cursor-pointer rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
          >
            {open ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {open && (
        <div className="max-h-[min(60vh,540px)] space-y-4 overflow-y-auto border-t border-border/60 px-3.5 py-3">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-2 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                {group.title}
              </p>
              <div className="space-y-2.5">
                {group.items.map((s) => (
                  <label key={s.key} className="block">
                    <span className="flex items-baseline justify-between text-[11px]">
                      <span>{s.label}</span>
                      <span className="font-mono text-muted-foreground">
                        {fmt(values[s.key], s.step)}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={values[s.key]}
                      onChange={(e) => set(s.key, parseFloat(e.target.value))}
                      className={cn('mt-0.5 block h-4 w-full cursor-pointer')}
                      style={{ accentColor: 'var(--accent)' }}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
