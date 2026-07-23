'use client'

import { useState } from 'react'
import { SiteHeader } from '@/components/site-header'
import { CarbonWeave, type WeaveMode } from '@/components/carbon-weave'
import { WeaveTuningPanel } from '@/components/weave-tuning'
import { pages, type PageKey } from '@/components/hero-pages'

export function CarbonSite() {
  // Both hover and click commit the current page — hover does not revert.
  const [currentKey, setCurrentKey] = useState<PageKey>('home')
  const [mode, setMode] = useState<WeaveMode>('light')
  const [tuningOpen, setTuningOpen] = useState(true)

  const changeMode = (m: WeaveMode) => {
    // Flip the theme class before React re-renders so the weave reads the
    // new computed background color when it retargets
    const cl = document.documentElement.classList
    cl.toggle('dark', m === 'dark')
    cl.toggle('light', m !== 'dark')
    setMode(m)
  }

  const Current =
    pages.find((p) => p.key === currentKey)?.component ?? pages[0].component

  return (
    <>
      {/* Persistent background: mounted once, shared by every page so the
          weave (and its cursor state) never resets on page swaps */}
      <div
        id="weave-container"
        aria-hidden="true"
        className="bg-load pointer-events-none fixed inset-0 z-0"
      >
        <div className="dot-grid absolute inset-0 text-foreground/[0.06]" />
        <CarbonWeave mode={mode} />
        {/* container gradient fade, driven by the tuning panel */}
        <div id="weave-gradient" className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
      </div>
      <SiteHeader
        currentKey={currentKey}
        onSelect={setCurrentKey}
        mode={mode}
        onModeChange={changeMode}
        tuningOpen={tuningOpen}
        onTuningToggle={() => setTuningOpen((v) => !v)}
      />
      <main className="relative z-10">
        {/* key remounts the hero on every swap so the entrance animation replays */}
        <div key={currentKey}>
          <Current />
        </div>
      </main>
      {tuningOpen && <WeaveTuningPanel mode={mode} />}
    </>
  )
}
