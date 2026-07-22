'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import type { WeaveMode } from '@/components/carbon-weave'

/**
 * Live tuning for the CarbonWeave shader — one profile for the light/calm
 * modes and one for dark. The panel edits the profile of whichever mode is
 * active; the weave blends between the two profiles with the same easing it
 * uses for the mode crossfade, reading the store every frame.
 */

export type WeaveTuning = {
  cell: number
  radius: number
  lift: number
  color: number
  ambient: number
  seamStr: number
  seamTint: number
  spreadR: number
  haloStr: number
  haloRad: number
  rayStr: number
  rayFade: number
  raySpread: number
  rayJitter: number
  rayLean: number
  lightAngle: number
  lightMix: number
  baseH: number
  gradIntH: number
  gradMidH: number
  gradH0: number
  gradH1: number
  gradH2: number
  baseV: number
  gradIntV: number
  gradMidV: number
  gradV0: number
  gradV1: number
  gradV2: number
}

export const WEAVE_LIGHT_DEFAULTS: WeaveTuning = {
  cell: 30,
  radius: 0.26,
  lift: 1,
  color: 1,
  ambient: 0.065,
  seamStr: 0.55,
  seamTint: 0.25,
  spreadR: 1.55,
  haloStr: 0.09,
  haloRad: 0.85,
  rayStr: 0.34,
  rayFade: 0.18,
  raySpread: 1,
  rayJitter: 0.2,
  rayLean: 0.25,
  lightAngle: 135,
  lightMix: 1,
  baseH: 0.1,
  gradIntH: 0.18,
  gradMidH: 0.5,
  gradH0: 0.9,
  gradH1: 0.5,
  gradH2: 0.1,
  baseV: -0.06,
  gradIntV: 0.15,
  gradMidV: 0.5,
  gradV0: 0.1,
  gradV1: 0.35,
  gradV2: 0.65,
}

export const WEAVE_DARK_DEFAULTS: WeaveTuning = {
  cell: 30,
  radius: 0.15,
  lift: 2,
  color: 1.5,
  ambient: 0.065,
  seamStr: 0.55,
  seamTint: 0.25,
  spreadR: 1.55,
  haloStr: 0.15,
  haloRad: 0.85,
  rayStr: 0.5,
  rayFade: 0.22,
  raySpread: 2.5,
  rayJitter: 0.28,
  rayLean: 0.2,
  lightAngle: 110,
  lightMix: 1,
  baseH: 0,
  gradIntH: 0.6,
  gradMidH: 0.5,
  gradH0: 1,
  gradH1: 0.15,
  gradH2: 0,
  baseV: -0.06,
  gradIntV: 0.15,
  gradMidV: 0.5,
  gradV0: 0.55,
  gradV1: 0.3,
  gradV2: 0,
}

export const WEAVE_TUNING: { light: WeaveTuning; dark: WeaveTuning } = {
  light: { ...WEAVE_LIGHT_DEFAULTS },
  dark: { ...WEAVE_DARK_DEFAULTS },
}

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
    title: 'Tow light',
    items: [
      { key: 'lightAngle', label: 'Idle light angle', min: 0, max: 360, step: 5 },
      { key: 'lightMix', label: 'Cursor light mix', min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    title: 'Horizontal tows',
    items: [
      { key: 'baseH', label: 'Base level', min: -0.3, max: 0.3, step: 0.01 },
      { key: 'gradIntH', label: 'Gradient intensity', min: 0, max: 0.6, step: 0.01 },
      { key: 'gradMidH', label: 'Gradient span mid', min: 0.1, max: 0.9, step: 0.05 },
      { key: 'gradH0', label: 'Shade · light end', min: 0, max: 1, step: 0.05 },
      { key: 'gradH1', label: 'Shade · middle', min: 0, max: 1, step: 0.05 },
      { key: 'gradH2', label: 'Shade · far end', min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    title: 'Vertical tows',
    items: [
      { key: 'baseV', label: 'Base level', min: -0.3, max: 0.3, step: 0.01 },
      { key: 'gradIntV', label: 'Gradient intensity', min: 0, max: 0.6, step: 0.01 },
      { key: 'gradMidV', label: 'Gradient span mid', min: 0.1, max: 0.9, step: 0.05 },
      { key: 'gradV0', label: 'Shade · top', min: 0, max: 1, step: 0.05 },
      { key: 'gradV1', label: 'Shade · middle', min: 0, max: 1, step: 0.05 },
      { key: 'gradV2', label: 'Shade · bottom', min: 0, max: 1, step: 0.05 },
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

export function WeaveTuningPanel({ mode }: { mode: WeaveMode }) {
  const profile = mode === 'dark' ? 'dark' : 'light'
  const [values, setValues] = useState<WeaveTuning>({ ...WEAVE_TUNING[profile] })
  const [open, setOpen] = useState(true)

  // Re-sync the sliders whenever the edited profile switches with the mode
  useEffect(() => {
    setValues({ ...WEAVE_TUNING[profile] })
  }, [profile])

  const set = (key: keyof WeaveTuning, v: number) => {
    WEAVE_TUNING[profile][key] = v
    setValues((s) => ({ ...s, [key]: v }))
  }
  const reset = () => {
    const defaults =
      profile === 'dark' ? WEAVE_DARK_DEFAULTS : WEAVE_LIGHT_DEFAULTS
    Object.assign(WEAVE_TUNING[profile], defaults)
    setValues({ ...defaults })
  }

  return (
    <div className="fixed right-4 bottom-4 z-[60] w-72 overflow-hidden rounded-xl border border-border/60 bg-card/85 text-card-foreground shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <span className="text-xs font-semibold tracking-wide uppercase">
          Weave tuning ·{' '}
          <span className="text-accent">{profile === 'dark' ? 'dark' : 'light'}</span>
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
          <p className="text-[10px] leading-snug text-muted-foreground">
            Editing the {profile} profile — switch display mode in the navbar
            to tune the other one.
          </p>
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
