import type { ReactNode } from 'react'
import { NumberedDot } from '@/components/numbered-dot'

/* ------------------------------------------------------------------ */
/* Shared shell: full-viewport, centered, dotted texture + stagger     */
/* ------------------------------------------------------------------ */

function HeroShell({
  index,
  eyebrow,
  children,
}: {
  index: string
  eyebrow: string
  children: ReactNode
}) {
  // pt-16 must match the h-16 fixed glass header; the section spans the
  // viewport over the persistent fixed weave layer rendered in CarbonSite.
  return (
    <section className="relative flex h-svh items-center pt-16">
      <div className="relative mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="hero-stagger">
          <div className="flex items-center gap-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <NumberedDot value={index} variant="outline" size="sm" />
            {eyebrow}
          </div>
          {children}
        </div>
      </div>
    </section>
  )
}

function PrimaryCta({ children }: { children: ReactNode }) {
  return (
    <a
      href="mailto:CarbonStudio.TechSupport@scotiabank.com"
      className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
    >
      {children}
      <span aria-hidden="true">→</span>
    </a>
  )
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

function HeroHome() {
  return (
    <HeroShell index="00" eyebrow="Internal product & platform team">
      <h1 className="mt-8 max-w-5xl text-balance text-5xl leading-[0.95] font-semibold tracking-tight sm:text-7xl lg:text-8xl">
        We build precise
        <br />
        software,{' '}
        <span className="font-light text-muted-foreground">focused on</span>{' '}
        value.
      </h1>
      <p className="mt-8 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
        Carbon Studio is a small, specialized team working entirely on internal
        products and platforms. We move fast on the systems our organization
        depends on — from first prototype to production scale.
      </p>
      <dl className="mt-16 grid max-w-3xl grid-cols-2 gap-x-6 gap-y-8 border-t border-border pt-10 sm:grid-cols-4">
        {[
          { k: '10+', v: 'Years shipping' },
          { k: '60+', v: 'Systems in production' },
          { k: '8', v: 'Focused specialists' },
          { k: '100%', v: 'Internal focus' },
        ].map((s) => (
          <div key={s.v}>
            <dt className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {s.k}
            </dt>
            <dd className="mt-1 text-sm text-muted-foreground">{s.v}</dd>
          </div>
        ))}
      </dl>
    </HeroShell>
  )
}

/* ------------------------------------------------------------------ */
/* Work                                                                */
/* ------------------------------------------------------------------ */

const projects = [
  { name: 'Meridian', category: 'Fintech platform', year: '2025' },
  { name: 'Fieldnote', category: 'Mobile app', year: '2024' },
  { name: 'Lattice', category: 'Developer platform', year: '2024' },
]

function HeroWork() {
  return (
    <HeroShell index="01" eyebrow="Selected work">
      <h1 className="mt-8 max-w-4xl text-balance text-5xl leading-[0.98] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
        A few products{' '}
        <span className="font-light text-muted-foreground">
          we&apos;re proud of.
        </span>
      </h1>
      <p className="mt-8 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
        Long-term partnerships with teams who care about the details. Here is a
        small selection of recent work.
      </p>
      <ul className="mt-12 max-w-3xl divide-y divide-border border-y border-border">
        {projects.map((p, i) => (
          <li key={p.name} className="flex items-center gap-5 py-5">
            <NumberedDot value={i + 1} variant="solid" size="md" />
            <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-xl font-medium tracking-tight sm:text-2xl">
                {p.name}
              </span>
              <span className="text-sm text-muted-foreground">
                {p.category}
              </span>
            </div>
            <span className="font-mono text-sm text-muted-foreground">
              {p.year}
            </span>
          </li>
        ))}
      </ul>
    </HeroShell>
  )
}

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */

function HeroAbout() {
  return (
    <HeroShell index="02" eyebrow="About the studio">
      <h1 className="mt-8 max-w-4xl text-balance text-5xl leading-[0.98] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
        A specialized team that treats your product{' '}
        <span className="font-light text-muted-foreground">like our own.</span>
      </h1>
      <p className="mt-8 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
        Carbon Studio was founded on a simple belief: great software comes from
        small, high-performance teams of people who care deeply about the
        details. We skip the account managers and hand-offs — you work directly
        with the people building your product.
      </p>
      <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
        The result is fewer meetings, faster decisions, and software that holds
        up long after launch.
      </p>
    </HeroShell>
  )
}

/* ------------------------------------------------------------------ */
/* Values                                                              */
/* ------------------------------------------------------------------ */

const values = [
  'Craft over speed',
  'Radical clarity',
  'Own the outcome',
  'Build to last',
  'Stay curious',
  'Small on purpose',
]

function HeroValues() {
  return (
    <HeroShell index="03" eyebrow="What we value">
      <h1 className="mt-8 max-w-4xl text-balance text-5xl leading-[0.98] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
        Principles that shape{' '}
        <span className="font-light text-muted-foreground">
          every decision.
        </span>
      </h1>
      <ul className="mt-12 grid max-w-3xl gap-x-8 gap-y-5 sm:grid-cols-2">
        {values.map((v, i) => (
          <li key={v} className="flex items-center gap-4">
            <NumberedDot value={i + 1} variant="accent" size="md" />
            <span className="text-lg font-medium tracking-tight">{v}</span>
          </li>
        ))}
      </ul>
    </HeroShell>
  )
}

/* ------------------------------------------------------------------ */
/* Team                                                                */
/* ------------------------------------------------------------------ */

const team = [
  { name: 'Elena Ruiz', role: 'Founder · Engineering' },
  { name: 'Marcus Feld', role: 'Principal Engineer' },
  { name: 'Nadia Cole', role: 'Design Lead' },
  { name: 'Theo Marsh', role: 'Staff Engineer' },
]

function HeroTeam() {
  return (
    <HeroShell index="04" eyebrow="The team">
      <h1 className="mt-8 max-w-4xl text-balance text-5xl leading-[0.98] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
        Small team. Specialized people.{' '}
        <span className="font-light text-muted-foreground">No hand-offs.</span>
      </h1>
      <ul className="mt-12 grid max-w-3xl gap-x-8 gap-y-5 sm:grid-cols-2">
        {team.map((m, i) => (
          <li key={m.name} className="flex items-center gap-4">
            <NumberedDot value={i + 1} variant="solid" size="md" />
            <div>
              <p className="text-lg font-medium tracking-tight">{m.name}</p>
              <p className="text-sm text-muted-foreground">{m.role}</p>
            </div>
          </li>
        ))}
      </ul>
    </HeroShell>
  )
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */

export type PageKey = 'home' | 'work' | 'about' | 'values' | 'team'

export const pages: {
  key: PageKey
  label: string
  component: () => ReactNode
}[] = [
  { key: 'home', label: 'Home', component: HeroHome },
  { key: 'work', label: 'Work', component: HeroWork },
  { key: 'about', label: 'About', component: HeroAbout },
  { key: 'values', label: 'Values', component: HeroValues },
  { key: 'team', label: 'Team', component: HeroTeam },
]
