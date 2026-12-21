import { CLIENTS } from '../../data/growth'

/**
 * Continuous logo marquee — replaces the 4x4 static grid, which ate a screen
 * of vertical space to say one thing.
 *
 * Two rows travelling in opposite directions. Each track holds the row twice
 * and translates exactly -50%, so the second copy lands where the first began
 * and the loop is seamless. CSS animation rather than JS/framer: this runs for
 * the life of the page and belongs on the compositor.
 *
 * Hovering pauses both rows (and the hovered tile lifts) so a visitor can
 * actually read a logo that caught their eye.
 */

/* Each row's set is repeated so one copy stays wider than a large screen. */
const HALF = Math.ceil(CLIENTS.length / 2)
const ROW_A = [...CLIENTS.slice(0, HALF), ...CLIENTS.slice(0, HALF)]
const ROW_B = [...CLIENTS.slice(HALF), ...CLIENTS.slice(HALF)]

/* Per-tile bob. Prime-ish durations and negative delays mean no two tiles are
   ever at the same point in their cycle — the belt carries them sideways while
   each one rises and falls on its own clock, so the row never looks like a
   single rigid block sliding past. */
const FLOAT = [
  { dur: 4.3, delay: -0.0, lift: 20 },
  { dur: 5.1, delay: -1.7, lift: 30 },
  { dur: 3.7, delay: -2.9, lift: 16 },
  { dur: 5.9, delay: -0.8, lift: 26 },
  { dur: 4.7, delay: -3.4, lift: 34 },
  { dur: 6.3, delay: -2.1, lift: 18 },
  { dur: 3.9, delay: -4.2, lift: 28 },
]

function Tile({ slug, name, vertical, idx }: { slug: string; name: string; vertical: string; idx: number }) {
  const f = FLOAT[idx % FLOAT.length]
  return (
    <div
      title={`${name} — ${vertical}`}
      className="zs-float group/tile mx-3 flex h-[88px] w-[190px] shrink-0 items-center justify-center rounded-[20px] border border-[#E2E2D8] bg-white px-6 transition-colors hover:border-[#D5EB4B]"
      style={{
        boxShadow: '0 18px 44px -34px rgba(40,44,36,0.45)',
        animationDuration: `${f.dur}s`,
        animationDelay: `${f.delay}s`,
        ['--zs-lift' as string]: `-${f.lift}px`,
      }}
    >
      <img
        src={`/logos/clients/${slug}.webp`}
        alt={name}
        /* not lazy: the belt scrolls tiles in from off-screen, so a lazy image
           pops in as an empty card. All 13 are ~115KB total as 120px-tall WebP and every one is
           guaranteed to be shown, so load them up front. Both copies share the
           same URLs, so each file is still fetched only once. */
        decoding="async"
        className="max-h-10 w-auto object-contain opacity-90 transition-opacity duration-300 group-hover/tile:opacity-100"
      />
    </div>
  )
}

function Row({ items, reverse = false, seconds }: { items: typeof CLIENTS; reverse?: boolean; seconds: number }) {
  return (
    <div className="zs-marquee flex w-max" style={{ animationDuration: `${seconds}s`, animationDirection: reverse ? 'reverse' : 'normal' }}>
      {/* the row, twice — the animation moves exactly one copy's width */}
      {[0, 1].map(copy => (
        <div key={copy} className="flex" aria-hidden={copy === 1}>
          {items.map((c, idx) => <Tile key={`${copy}-${idx}`} idx={idx} {...c} />)}
        </div>
      ))}
    </div>
  )
}

export default function ClientMarquee() {
  return (
    <div
      className="zs-marquee-mask group relative -mx-5 space-y-6 overflow-hidden py-6"
      role="list"
      aria-label="Clients we build for"
    >
      <Row items={ROW_A} seconds={64} />
      <Row items={ROW_B} seconds={56} reverse />
    </div>
  )
}
