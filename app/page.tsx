import { CarbonSite } from '@/components/carbon-site'

// Fully static: prerendered at build time, served as cached HTML for
// near-zero TTFB.
export const dynamic = 'force-static'

export default function Page() {
  return <CarbonSite />
}
