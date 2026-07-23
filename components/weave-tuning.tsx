'use client'

import { useEffect, useState } from 'react'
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
  liftArea: number
  color: number
  glowArea: number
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
  rayAngle: number
  rayTilt: number
  rayLen: number
  lightAngle: number
  lightMix: number
  baseH: number
  proxH: number
  gradIntH: number
  gradMidH: number
  gradH0: number
  gradH1: number
  gradH2: number
  baseV: number
  proxV: number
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
  liftArea: 1,
  color: 1,
  glowArea: 1,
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
  rayAngle: 90,
  rayTilt: 0.75,
  rayLen: 1,
  lightAngle: 135,
  lightMix: 1,
  baseH: 0.1,
  proxH: 0,
  gradIntH: 0.18,
  gradMidH: 0.5,
  gradH0: 0.9,
  gradH1: 0.5,
  gradH2: 0.1,
  baseV: -0.06,
  proxV: 0,
  gradIntV: 0.15,
  gradMidV: 0.5,
  gradV0: 0.1,
  gradV1: 0.35,
  gradV2: 0.65,
}

export const WEAVE_DARK_DEFAULTS: WeaveTuning = {
  cell: 27,
  radius: 0.13,
  lift: 2,
  liftArea: 2,
  color: 0.85,
  glowArea: 0.95,
  ambient: 0.08,
  seamStr: 0.95,
  seamTint: 0.3,
  spreadR: 1.1,
  haloStr: 0.245,
  haloRad: 0.75,
  rayStr: 0.38,
  rayFade: 0.4,
  raySpread: 0.15,
  rayJitter: 0.08,
  rayAngle: 90,
  rayTilt: 0.7,
  rayLen: 1.3,
  lightAngle: 140,
  lightMix: 1,
  baseH: -0.3,
  proxH: 0.6,
  gradIntH: 0.6,
  gradMidH: 0.5,
  gradH0: 1,
  gradH1: 0.25,
  gradH2: 0,
  baseV: 0.03,
  proxV: 0.6,
  gradIntV: 0.6,
  gradMidV: 0.35,
  gradV0: 1,
  gradV1: 0.5,
  gradV2: 0,
}

export const WEAVE_TUNING: { light: WeaveTuning; dark: WeaveTuning } = {
  light: { ...WEAVE_LIGHT_DEFAULTS },
  dark: { ...WEAVE_DARK_DEFAULTS },
}

/**
 * Container-level effects, applied as CSS on the fixed background layer
 * (#weave-container) and its overlay (#weave-gradient). Both default to off.
 */
export type WeaveContainer = {
  opacityOn: boolean
  opacity: number
  gradOn: boolean
  gradMode: 'color' | 'transparent'
  gradColor: string
  gradAngle: number
  gradStart: number
  gradEnd: number
}

export const WEAVE_CONTAINER_DEFAULTS: WeaveContainer = {
  opacityOn: false,
  opacity: 1,
  gradOn: false,
  gradMode: 'color',
  gradColor: '#0a0a0a',
  gradAngle: 180,
  gradStart: 40,
  gradEnd: 100,
}

export const WEAVE_CONTAINER: { light: WeaveContainer; dark: WeaveContainer } = {
  light: { ...WEAVE_CONTAINER_DEFAULTS },
  dark: { ...WEAVE_CONTAINER_DEFAULTS },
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
      { key: 'liftArea', label: 'Protrusion area', min: 0.3, max: 2.5, step: 0.05 },
      { key: 'color', label: 'Colour reveal', min: 0, max: 1.5, step: 0.05 },
      { key: 'glowArea', label: 'Glow area', min: 0.3, max: 2.5, step: 0.05 },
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
      { key: 'proxH', label: 'Proximity light', min: -0.6, max: 0.6, step: 0.01 },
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
      { key: 'proxV', label: 'Proximity light', min: -0.6, max: 0.6, step: 0.01 },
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
      { key: 'rayLen', label: 'Streak length', min: 0.4, max: 3, step: 0.05 },
      { key: 'rayFade', label: 'Streak fade', min: 0.06, max: 0.4, step: 0.01 },
      { key: 'raySpread', label: 'Streak blur', min: 0, max: 2.5, step: 0.05 },
      { key: 'rayJitter', label: 'Streak wobble', min: 0, max: 0.8, step: 0.02 },
      { key: 'rayAngle', label: 'Streak angle', min: 0, max: 360, step: 5 },
      { key: 'rayTilt', label: 'Streak tilt', min: 0, max: 1, step: 0.05 },
    ],
  },
]

function fmt(v: number, step: number) {
  const decimals = step >= 1 ? 0 : step >= 0.05 ? 2 : 3
  return v.toFixed(decimals)
}

function CRange({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-[11px]">
        <span>{label}</span>
        <span className="font-mono text-muted-foreground">{fmt(value, step)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mt-0.5 block h-4 w-full cursor-pointer"
        style={{ accentColor: 'var(--accent)' }}
      />
    </label>
  )
}

export function WeaveTuningPanel({ mode }: { mode: WeaveMode }) {
  const profile = mode === 'dark' ? 'dark' : 'light'
  const [values, setValues] = useState<WeaveTuning>({ ...WEAVE_TUNING[profile] })
  const [cvals, setCvals] = useState<WeaveContainer>({ ...WEAVE_CONTAINER[profile] })
  const [open, setOpen] = useState(true)

  // Re-sync the sliders whenever the edited profile switches with the mode
  useEffect(() => {
    setValues({ ...WEAVE_TUNING[profile] })
    setCvals({ ...WEAVE_CONTAINER[profile] })
  }, [profile])

  const set = (key: keyof WeaveTuning, v: number) => {
    WEAVE_TUNING[profile][key] = v
    setValues((s) => ({ ...s, [key]: v }))
  }
  const setC = <K extends keyof WeaveContainer>(key: K, v: WeaveContainer[K]) => {
    WEAVE_CONTAINER[profile][key] = v
    setCvals((s) => ({ ...s, [key]: v }))
  }
  const reset = () => {
    const defaults =
      profile === 'dark' ? WEAVE_DARK_DEFAULTS : WEAVE_LIGHT_DEFAULTS
    Object.assign(WEAVE_TUNING[profile], defaults)
    setValues({ ...defaults })
    Object.assign(WEAVE_CONTAINER[profile], WEAVE_CONTAINER_DEFAULTS)
    setCvals({ ...WEAVE_CONTAINER_DEFAULTS })
  }

  // Apply container-level effects as CSS on the background layer
  useEffect(() => {
    const cont = document.getElementById('weave-container')
    const grad = document.getElementById('weave-gradient')
    if (!cont || !grad) return
    cont.style.opacity = cvals.opacityOn ? String(cvals.opacity) : ''
    grad.style.background =
      cvals.gradOn && cvals.gradMode === 'color'
        ? `linear-gradient(${cvals.gradAngle}deg, transparent ${cvals.gradStart}%, ${cvals.gradColor} ${cvals.gradEnd}%)`
        : ''
    const mask =
      cvals.gradOn && cvals.gradMode === 'transparent'
        ? `linear-gradient(${cvals.gradAngle}deg, black ${cvals.gradStart}%, transparent ${cvals.gradEnd}%)`
        : ''
    cont.style.maskImage = mask
    cont.style.webkitMaskImage = mask
  }, [cvals])

  return (
    <div
      id="weave-tuning-card"
      className="fixed right-4 bottom-4 z-[60] w-72 overflow-hidden rounded-xl border border-border/60 bg-card/85 text-card-foreground shadow-xl backdrop-blur-md"
    >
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
                  <CRange
                    key={s.key}
                    label={s.label}
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={values[s.key]}
                    onChange={(v) => set(s.key, v)}
                  />
                ))}
              </div>
            </div>
          ))}

          <div>
            <p className="mb-2 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Container
            </p>
            <div className="space-y-2.5">
              <label className="flex items-center justify-between text-[11px]">
                <span>Opacity override</span>
                <input
                  type="checkbox"
                  checked={cvals.opacityOn}
                  onChange={(e) => setC('opacityOn', e.target.checked)}
                  className="cursor-pointer"
                  style={{ accentColor: 'var(--accent)' }}
                />
              </label>
              {cvals.opacityOn && (
                <CRange
                  label="Opacity"
                  min={0}
                  max={1}
                  step={0.01}
                  value={cvals.opacity}
                  onChange={(v) => setC('opacity', v)}
                />
              )}
              <label className="flex items-center justify-between text-[11px]">
                <span>Gradient fade</span>
                <input
                  type="checkbox"
                  checked={cvals.gradOn}
                  onChange={(e) => setC('gradOn', e.target.checked)}
                  className="cursor-pointer"
                  style={{ accentColor: 'var(--accent)' }}
                />
              </label>
              {cvals.gradOn && (
                <>
                  <label className="flex items-center justify-between text-[11px]">
                    <span>Fade to</span>
                    <select
                      value={cvals.gradMode}
                      onChange={(e) =>
                        setC('gradMode', e.target.value as 'color' | 'transparent')
                      }
                      className="cursor-pointer rounded border border-border/60 bg-card px-1.5 py-0.5 text-[11px]"
                    >
                      <option value="color">Colour</option>
                      <option value="transparent">Transparent</option>
                    </select>
                  </label>
                  {cvals.gradMode === 'color' && (
                    <label className="flex items-center justify-between text-[11px]">
                      <span>Colour</span>
                      <input
                        type="color"
                        value={cvals.gradColor}
                        onChange={(e) => setC('gradColor', e.target.value)}
                        className="h-6 w-10 cursor-pointer rounded border border-border/60 bg-transparent"
                      />
                    </label>
                  )}
                  <CRange
                    label="Angle"
                    min={0}
                    max={360}
                    step={5}
                    value={cvals.gradAngle}
                    onChange={(v) => setC('gradAngle', v)}
                  />
                  <CRange
                    label="Fade start %"
                    min={0}
                    max={100}
                    step={1}
                    value={cvals.gradStart}
                    onChange={(v) => setC('gradStart', v)}
                  />
                  <CRange
                    label="Fade end %"
                    min={0}
                    max={100}
                    step={1}
                    value={cvals.gradEnd}
                    onChange={(v) => setC('gradEnd', v)}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
