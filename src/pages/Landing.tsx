/**
 * Ledger homepage — Harbour theme.
 *
 * Navy water, sand-cream cards that warm into coral, one coral accent.
 * Motion: Lenis smooths the window; GSAP + ScrollTrigger drive the pinned phone
 * (its own screen scrolls while insight cards surface around it), the fanned cards,
 * the scroll-filled statement, the jar split and the velocity marquee.
 * Under prefers-reduced-motion every section renders as a calm static page.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import { useApp } from '../lib/store'
import { useCountUp } from '../components/Amount'
import { formatINR } from '../lib/money'
import LedgerLogo from '../components/Logo'
import { useSmoothScroll } from '../lib/motion'
import { TideChart, StreamChart, smoothPath, type StreamSeries } from '../components/charts/Flow'
import '../landing.css'

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)

const MOTION = '(prefers-reduced-motion: no-preference)'
const DESK = '(min-width: 861px)'
const rs = (n: number) => formatINR(n * 100)

/* ============================================================
   Sample data (illustration only — the real app uses yours)
   ============================================================ */

const TIDE_NOW = [0, 120, 260, 260, 540, 610, 980, 1060, 1180, 1610, 1690].map((v) => v * 100)
const TIDE_PREV = [0, 90, 310, 420, 520, 700, 760, 1100, 1240, 1300, 1460, 1720, 1810, 1990, 2050, 2290, 2380, 2400, 2610, 2770, 2830, 3050, 3120, 3190, 3420, 3480, 3610, 3700, 3790, 3920].map((v) => v * 100)

const STREAM_LABELS = ['15 Oct', '18 Oct', '21 Oct', '24 Oct', '27 Oct', '30 Oct', '2 Nov', '5 Nov', '8 Nov', '11 Nov']
const STREAM: StreamSeries[] = [
  { id: 'food', label: 'Food & drinks', color: '#ff6f5e', values: [180, 240, 210, 330, 420, 160, 260, 310, 470, 380].map((v) => v * 100) },
  { id: 'transport', label: 'Transport', color: '#d9a441', values: [90, 60, 120, 80, 150, 40, 110, 70, 130, 90].map((v) => v * 100) },
  { id: 'fun', label: 'Entertainment', color: '#b07aa1', values: [120, 0, 60, 199, 80, 0, 150, 99, 60, 120].map((v) => v * 100) },
  { id: 'study', label: 'Education', color: '#4f7cc4', values: [0, 120, 40, 0, 60, 220, 0, 50, 0, 70].map((v) => v * 100) },
  { id: 'groceries', label: 'Groceries', color: '#6fae8f', values: [140, 0, 90, 60, 0, 120, 80, 0, 160, 40].map((v) => v * 100) },
]

const MERCHANTS = [
  ['Chai + samosa', 'Metro recharge', 'Blinkit run', 'Mess lunch', 'Netflix split', 'Photocopies', 'Auto to campus', 'Cold coffee'],
  ['Zomato order', 'Bus pass top-up', 'Reference book', 'Movie night', 'Fruits & veggies', 'Rapido ride', 'Campus café', 'Haircut'],
  ['Spotify duet', 'Lab file printing', 'Milk & eggs', 'Laundry', 'Canteen snacks', 'Phone cable', 'Gift for friend', 'Notebooks'],
]

/* ============================================================
   Shared bits
   ============================================================ */

function useLive(root: React.RefObject<HTMLElement | null>, cls: string, setup: (q: (s: string) => HTMLElement[], desk: boolean) => void, deps: unknown[] = []) {
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add({ desk: DESK, motion: MOTION }, (c) => {
      const { desk, motion } = c.conditions as { desk: boolean; motion: boolean }
      const el = root.current
      if (!motion || !el) return
      el.classList.add(cls)
      setup(gsap.utils.selector(el) as (s: string) => HTMLElement[], desk)
      return () => el.classList.remove(cls)
    })
    return () => mm.revert()
  }, { scope: root, dependencies: deps })
}

/** Wide two-tone headline whose words rise out of a mask when it scrolls in. */
function Rise({ as: Tag = 'h2', className = '', children }: { as?: 'h1' | 'h2' | 'h3'; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MOTION, () => {
      const el = ref.current
      if (!el) return
      const split = SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'rise-line' })
      gsap.from(split.words, {
        yPercent: 115,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      })
      return () => split.revert()
    })
    return () => mm.revert()
  }, { scope: ref })
  return <Tag ref={ref} className={`lx-rise ${className}`}>{children}</Tag>
}

function Phone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`ph ${className}`}>
      <div className="ph-screen">
        <div className="ph-notch" />
        {children}
      </div>
    </div>
  )
}

function StatusBar() {
  return (
    <div className="ph-status">
      <span>9:41</span>
      <span className="ph-status-r"><i /><i /><i /></span>
    </div>
  )
}

function Spark({ values, w = 220, h = 54 }: { values: number[]; w?: number; h?: number }) {
  const max = Math.max(...values)
  const pts = values.map((v, i) => [4 + (i / (values.length - 1)) * (w - 8), h - 4 - (v / max) * (h - 10)] as [number, number])
  const line = smoothPath(pts)
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="spark" aria-hidden="true">
      <path d={`${line} L${pts[pts.length - 1][0]},${h} L${pts[0][0]},${h} Z`} className="spark-fill" />
      <path d={line} className="spark-line" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4" className="spark-buoy" />
    </svg>
  )
}

/** The app's dashboard, in miniature, long enough to scroll inside the phone. */
function PhoneDash() {
  return (
    <div className="ph-scroll">
      <StatusBar />
      <p className="pd-kicker">Tue, 11 Nov · 19 days left</p>
      <p className="pd-hi">Good evening, Aarav</p>
      <div className="pd-card pd-hero">
        <span className="pd-label">Total balance</span>
        <b className="pd-big">₹24,850</b>
        <span className="pd-split"><i style={{ width: '40%' }} /><i style={{ width: '13%' }} /></span>
        <span className="pd-legend">Savings 40% · Guilt-free 13%</span>
      </div>
      <div className="pd-two">
        <div className="pd-card pd-navy"><span className="pd-label">Strict savings</span><b>₹10,000</b></div>
        <div className="pd-card pd-hot"><span className="pd-label">Guilt-free left</span><b>₹3,120</b></div>
      </div>
      <div className="pd-card">
        <span className="pd-label">This month so far</span>
        <b className="pd-mid">₹1,610</b>
        <Spark values={[0, 120, 260, 260, 540, 610, 980, 1060, 1180, 1610]} />
      </div>
      <div className="pd-card">
        <span className="pd-label">Safe to spend today</span>
        <b className="pd-big">₹156</b>
        <span className="pd-note">Guilt-free left, split over 19 days</span>
      </div>
      <div className="pd-card">
        <span className="pd-label">Where it went</span>
        {[['Food & drinks', 39, '#ff6f5e'], ['Shopping', 26, '#e8908a'], ['Transport', 19, '#d9a441'], ['Entertainment', 16, '#b07aa1']].map(([l, p, c]) => (
          <div className="pd-rank" key={l as string}>
            <span><i style={{ background: c as string }} />{l}</span><em>{p}%</em>
            <span className="pd-track"><span style={{ width: `${(p as number) * 2.4}%` }} /></span>
          </div>
        ))}
      </div>
      <div className="pd-card">
        <span className="pd-label">Recurring</span>
        {[['Netflix split', 'Tomorrow', 199], ['Spotify duet', '14 Nov', 149], ['Hostel rent', '1 Dec', 6500]].map(([n, d, a]) => (
          <div className="pd-row" key={n as string}><span>{n}<em>{d}</em></span><b>{rs(a as number)}</b></div>
        ))}
      </div>
      <div className="pd-card">
        <span className="pd-label">Laptop fund</span>
        <b className="pd-mid">₹18,000 <em>of ₹45,000</em></b>
        <span className="pd-bar"><span style={{ width: '40%' }} /></span>
      </div>
    </div>
  )
}

/* ============================================================
   NAV
   ============================================================ */

function Nav({ onDemo }: { onDemo: () => void }) {
  const [state, setState] = useState({ solid: false, hidden: false })
  useEffect(() => {
    let last = window.scrollY
    let hidden = false
    const onScroll = () => {
      const y = window.scrollY
      if (y <= 400 || y < last - 4) hidden = false
      else if (y > last + 4) hidden = true
      setState({ solid: y > 24, hidden })
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header className={`lx-nav ${state.solid ? 'solid' : ''} ${state.hidden ? 'away' : ''}`}>
      <Link to="/" className="lx-brand" aria-label="Ledger home">
        <LedgerLogo size={28} />
        <span>Ledger</span>
      </Link>
      <nav className="lx-nav-l" aria-label="Sections">
        <a href="#how">How it works</a>
        <a href="#features">Features</a>
        <Link to="/privacy">Privacy</Link>
      </nav>
      <div className="lx-nav-r">
        <button type="button" className="lx-link" onClick={onDemo}>Demo</button>
        <Link to="/login" className="lx-link">Log in</Link>
        <Link to="/signup" className="lx-btn lx-btn-coral lx-btn-sm">Get started</Link>
      </div>
    </header>
  )
}

/* ============================================================
   HERO — copy on the left, phone on the right. On desktop the
   section pins: the phone's screen scrolls and the list of notes
   beside it lights up one by one. A slow tide rolls underneath.
   ============================================================ */

/** Layered sea: each layer is a smooth wave drawn twice as wide so it can drift in a loop. */
const WAVE_W = 1440
function wavePath(amp: number, len: number, phase: number, base: number, h: number): string {
  const pts: [number, number][] = []
  for (let x = 0; x <= WAVE_W * 2; x += 60) pts.push([x, base + Math.sin((x / len) * Math.PI * 2 + phase) * amp])
  return `${smoothPath(pts)} L${WAVE_W * 2},${h} L0,${h} Z`
}
const WAVES = [
  { d: wavePath(10, 720, 0.4, 40, 200), cls: 'w-back' },
  { d: wavePath(14, 480, 2.1, 80, 200), cls: 'w-mid' },
  { d: wavePath(8, 360, 4.0, 120, 200), cls: 'w-front' },
]

function Tide({ className = '' }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MOTION, () => {
      const layers = gsap.utils.toArray<SVGGElement>('.wave', root.current)
      layers.forEach((l, i) => {
        gsap.to(l, { xPercent: -50, duration: [38, 26, 18][i], ease: 'none', repeat: -1 })
      })
      gsap.from(layers, { yPercent: 60, duration: 1.6, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: root.current, start: 'top 95%', once: true } })
    })
    return () => mm.revert()
  }, { scope: root })
  return (
    <div className={`sea ${className}`} ref={root} aria-hidden="true">
      <svg viewBox={`0 0 ${WAVE_W} 200`} preserveAspectRatio="none">
        {WAVES.map((w) => (
          <g key={w.cls} className={`wave ${w.cls}`}>
            <path d={w.d} />
          </g>
        ))}
      </svg>
    </div>
  )
}

/* ============================================================
   OPENING — the wordmark splits. A hairline between LED and GER
   opens into a slit, a circle, then a wide window onto a night
   valley, pushing the halves apart. Nav drops, the bottom bar rises.
   ============================================================ */

const VALLEY = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260407_043131_ebe2f0b5-9acc-4a4f-b2c1-7297f1a3beb9.mp4'

function Opening({ onDemo }: { onDemo: () => void }) {
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add({ motion: MOTION, phone: '(max-width: 720px)' }, (c) => {
      const { motion, phone } = c.conditions as { motion: boolean; phone: boolean }
      const q = gsap.utils.selector(root)
      if (!motion) {
        video.current?.pause()
        return
      }
      const pill = q('.op-pill')[0] as HTMLElement
      const full = phone ? pill.offsetHeight : pill.offsetWidth
      const prop = phone ? 'height' : 'width'
      const fs = parseFloat(getComputedStyle(root.current!).getPropertyValue('--fs')) || 120
      const tl = gsap.timeline({ delay: 0.25, defaults: { ease: 'power3.inOut' } })
      tl.set(q('.op-line'), { autoAlpha: 1 })
        .set(pill, { [prop]: 2, clipPath: phone ? 'inset(0 50%)' : 'inset(50% 0)' })
        .set(q('.op-gap'), { gap: phone ? 6 : 8 })
        .to(pill, { clipPath: 'inset(0% 0%)', duration: 0.35, ease: 'power2.out' })
        .to(q('.op-line'), { autoAlpha: 0, duration: 0.3 }, 0.45)
        .to(pill, { [prop]: fs * 0.16, duration: 0.35 }, 0.3)
        .to(pill, { [prop]: phone ? full * 0.55 : fs * 0.9, duration: 0.55 }, 0.65)
        .to(pill, { [prop]: full, duration: 0.8, ease: 'expo.out', clearProps: prop }, 1.2)
        .to(q('.op-gap'), { gap: phone ? 14 : fs * 0.09, duration: 1.4, clearProps: 'gap' }, 0.6)
        .from(q('.op-bar > *'), { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 1.25)
        .from(q('.op-rule'), { scaleX: 0, duration: 1.1, ease: 'expo.out' }, 1.3)
        .from(q('.op-chip'), { y: 10, autoAlpha: 0, duration: 0.6, ease: 'expo.out' }, 1.7)

      // Scrolling away: the window keeps growing and the word drifts apart.
      gsap.to(q('.op-led'), { xPercent: phone ? 0 : -18, yPercent: phone ? -30 : 0, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to(q('.op-ger'), { xPercent: phone ? 0 : 18, yPercent: phone ? 30 : 0, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to(q('.op-pill video'), { scale: 1.15, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
    })
    return () => mm.revert()
  }, { scope: root })

  return (
    <section className="op" ref={root} aria-label="Ledger">
      <h1 className="op-word">
        <span className="sr-only">Ledger — spend without the guilt</span>
        <span className="op-gap" aria-hidden="true">
          <span className="op-led">LED</span>
          <span className="op-pill">
            <video ref={video} src={VALLEY} autoPlay muted loop playsInline preload="auto" onLoadedData={(e) => e.currentTarget.classList.add('on')} />
            <span className="op-line" />
            <span className="op-chip"><i />₹156 safe to spend today</span>
          </span>
          <span className="op-ger">GER</span>
        </span>
      </h1>

      <div className="op-bar">
        <p className="op-copy">
          <b className="op-drop">S</b>pend without the guilt. Ledger keeps your savings out of reach,
          shows what's yours to spend, and turns it into one number for today.
        </p>
        <span className="op-rule" aria-hidden="true" />
        <div className="op-ctas">
          <button type="button" className="lx-btn lx-btn-line" onClick={onDemo}>Try the demo</button>
          <Link to="/signup" className="lx-btn lx-btn-coral">Start free</Link>
        </div>
      </div>
    </section>
  )
}

const NOTES = [
  { k: 'Safe to spend', t: '₹156 today', s: 'Guilt-free left, over 19 days' },
  { k: 'Recurring', t: 'Netflix split tomorrow', s: '₹199 from guilt-free' },
  { k: 'Budget', t: 'Food is at 82%', s: '₹270 left for November' },
  { k: 'Goal', t: 'Laptop fund 40% there', s: '₹18,000 of ₹45,000' },
]

function Hero({ onDemo }: { onDemo: () => void }) {
  const root = useRef<HTMLElement>(null)

  useLive(root, 'h-live', (q, desk) => {
    const title = q('.h-title')[0]
    const split = SplitText.create(title, { type: 'lines,words', mask: 'lines', linesClass: 'rise-line' })
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, scrollTrigger: { trigger: root.current, start: 'top 75%', once: true } })
    intro
      .from(q('.h-pill'), { y: 16, autoAlpha: 0, duration: 0.9 })
      .from(split.words, { yPercent: 115, duration: 1.3, stagger: 0.07 }, 0.1)
      .from(q('.h-sub'), { y: 20, autoAlpha: 0, duration: 1 }, 0.55)
      .from(q('.h-ctas > *'), { y: 20, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.65)
      .from(q('.h-phone-in'), { y: 120, rotate: 4, autoAlpha: 0, duration: 1.6 }, 0.3)
    if (!desk) return

    const screen = q('.ph-scroll')[0]
    const view = q('.h-phone .ph-screen')[0]
    const travel = () => -(screen.scrollHeight - view.clientHeight + 24)
    const notes = q('.h-note')
    gsap.set(q('.h-notes'), { top: () => q('.h-lead')[0].offsetTop })

    const tl = gsap.timeline({
      scrollTrigger: { trigger: root.current, start: 'top top', end: '+=200%', pin: true, scrub: 1, invalidateOnRefresh: true },
    })
    tl.to(q('.h-lead'), { autoAlpha: 0, y: -24, duration: 0.5 }, 0)
      .to(q('.h-notes'), { autoAlpha: 1, duration: 0.3 }, 0.4)
      .to(screen, { y: travel, duration: 3.2, ease: 'none' }, 0.4)
    notes.forEach((n, i) => {
      tl.to(n, { opacity: 1, x: 0, duration: 0.3, ease: 'power2.out' }, 0.6 + i * 0.75)
      if (i < notes.length - 1) tl.to(n, { opacity: 0.4, duration: 0.3 }, 0.6 + (i + 1) * 0.75)
    })
    tl.to({}, { duration: 0.3 })
  })

  return (
    <section className="h-stage" id="how" ref={root} aria-label="Safe to spend">
      <div className="h-copy">
        <p className="h-pill">One number a day</p>
        <h2 className="h-title">Know what's <span className="coral">safe to spend</span></h2>
        <div className="h-lead">
          <p className="h-sub">
            Ledger splits your balance into savings you don't touch and money you can spend freely,
            then tells you what's safe to spend today.
          </p>
          <div className="h-ctas">
            <button type="button" className="lx-btn lx-btn-line" onClick={onDemo}>Open the demo</button>
          </div>
        </div>
        <ol className="h-notes" aria-hidden="true">
          {NOTES.map((n, i) => (
            <li key={i} className="h-note">
              <span className="hn-i">{String(i + 1).padStart(2, '0')}</span>
              <span className="hn-k">{n.k}</span>
              <b>{n.t}</b>
              <span className="hn-s">{n.s}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="h-phone">
        <div className="h-phone-in">
          <Phone><PhoneDash /></Phone>
        </div>
      </div>
      <Tide className="h-sea" />
    </section>
  )
}

/* ============================================================
   RECEIPT — the month, printed. A till slip unrolls as you
   scroll and totals up to today's safe-to-spend figure.
   ============================================================ */

const SLIP: [string, string, number][] = [
  ['01 Nov', 'Pocket money in', 8000],
  ['01 Nov', 'Moved to savings', -2400],
  ['03 Nov', 'Mess lunch × 5', -450],
  ['05 Nov', 'Metro recharge', -200],
  ['08 Nov', 'Reference book', -380],
  ['09 Nov', 'Movie night', -260],
  ['11 Nov', 'Blinkit run', -340],
  ['12 Nov', 'Bills coming up', -1005],
]

function Receipt() {
  const root = useRef<HTMLElement>(null)
  useLive(root, 'rc-live', (q) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: q('.rc-slip')[0], start: 'top 80%', end: 'bottom 60%', scrub: 1 } })
    tl.from(q('.rc-paper'), { clipPath: 'inset(0 0 100% 0)', ease: 'none', duration: 1 })
      .from(q('.rc-line'), { autoAlpha: 0, x: -10, stagger: 0.08, duration: 0.2 }, 0.05)
      .from(q('.rc-total'), { autoAlpha: 0, scale: 0.94, duration: 0.25 }, 0.8)
  })
  const left = SLIP.reduce((s, [, , a]) => s + a, 0)
  return (
    <section className="rc" ref={root} aria-label="The month on one slip">
      <div className="rc-copy">
        <Rise className="lx-h2">Your month, <span className="coral">on one slip</span></Rise>
        <p className="lx-lede">
          Money in, savings set aside, what you spent and the bills still to come.
          What's left is split over the days remaining, so you know today's number.
        </p>
      </div>
      <div className="rc-slip">
        <div className="rc-paper">
          <div className="rc-head">
            <span>LEDGER</span>
            <span>November · day 12</span>
          </div>
          {SLIP.map(([d, l, a]) => (
            <div className="rc-line" key={l}>
              <em>{d}</em>
              <span>{l}</span>
              <b className={a > 0 ? 'in' : ''}>{a > 0 ? '+' : '−'}{rs(Math.abs(a))}</b>
            </div>
          ))}
          <div className="rc-rule" />
          <div className="rc-line rc-sum"><em /> <span>Left to spend</span><b>{rs(left)}</b></div>
          <div className="rc-line rc-sum"><em /> <span>Days left</span><b>19</b></div>
          <div className="rc-total">
            <span>Safe to spend today</span>
            <b>{rs(Math.floor(left / 19))}</b>
          </div>
          <p className="rc-foot">No bank login. You type it in, it stays yours.</p>
        </div>
      </div>
    </section>
  )
}


/* ============================================================
   STATEMENT — words fill in as you scroll
   ============================================================ */

function Statement() {
  const root = useRef<HTMLElement>(null)
  useLive(root, 'st-live', (q) => {
    const split = SplitText.create(q('.st-text')[0], { type: 'words' })
    gsap.fromTo(split.words, { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: q('.st-text')[0], start: 'top 80%', end: 'bottom 45%', scrub: true },
    })
  })
  return (
    <section className="st" ref={root}>
      <p className="st-text">
        Chai, a metro top-up, one more late-night order. <span className="coral">Small spends add up quietly.</span> Ledger
        keeps count, so the last week of the month feels like the first.
      </p>
      <p className="st-note">Built for pocket money, stipends and first salaries. <Link to="/signup">Start your ledger</Link></p>
    </section>
  )
}

/* ============================================================
   JARS — one balance, three jars
   ============================================================ */


/* ============================================================
   FEATURES — bento of small working views
   ============================================================ */

function SafeCard() {
  const ranges = [['Today', 156], ['Week', 1092], ['Month', 2960]] as const
  const [i, setI] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setI((v) => (v + 1) % 3), 2600)
    return () => window.clearInterval(id)
  }, [])
  const n = useCountUp(ranges[i][1], true, 700)
  return (
    <article className="bento-card lx-card b-safe">
      <div className="b-head">
        <div>
          <h3>Know what's safe to spend</h3>
          <p>Your guilt-free money, split over the days left in the month.</p>
        </div>
        <div className="seg" role="presentation">
          {ranges.map(([l], k) => <span key={l} className={k === i ? 'on' : ''}>{l}</span>)}
        </div>
      </div>
      <b className="b-big">{rs(n)}</b>
      <Spark values={[2960, 2810, 2790, 2600, 2450, 2440, 2210, 2050, 1980, 1760, 1610]} w={520} h={70} />
    </article>
  )
}

function HideCard() {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setShown((v) => !v), 2400)
    return () => window.clearInterval(id)
  }, [])
  return (
    <article className="bento-card lx-card b-hide">
      <h3>Private by default</h3>
      <p>The big total stays hidden until you choose to look.</p>
      <div className="hide-box">
        <span className={`hide-num ${shown ? 'show' : ''}`}>
          <span className="hn-real">₹24,850</span>
          <span className="hn-mask">₹ ● ● ● ● ●</span>
        </span>
        <button type="button" className="hide-btn" tabIndex={-1} aria-hidden="true">{shown ? 'Hide balance' : 'Show balance'}</button>
      </div>
    </article>
  )
}

function Features() {
  const root = useRef<HTMLElement>(null)
  useLive(root, 'bt-live', (q) => {
    ScrollTrigger.batch(q('.bento-card'), {
      start: 'top 88%', once: true,
      onEnter: (b) => gsap.from(b, { y: 70, autoAlpha: 0, rotateX: -8, transformOrigin: '50% 100%', duration: 1.2, ease: 'expo.out', stagger: 0.1 }),
    })
    gsap.from(q('.bb-fill'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.4, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: q('.b-budget')[0], start: 'top 80%', once: true } })
    gsap.from(q('.ring-arc'), { strokeDashoffset: 264, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: q('.b-goal')[0], start: 'top 80%', once: true } })
  })
  return (
    <section className="bento" id="features" ref={root}>
      <p className="lx-kicker">Features</p>
      <Rise className="lx-h2">Small screens. <span className="coral">Clear answers.</span></Rise>
      <div className="bento-grid">
        <SafeCard />
        <HideCard />
        <article className="bento-card lx-card b-budget">
          <h3>Budgets that warn early</h3>
          <p>Each category fills up as you spend, and turns coral before it runs out.</p>
          {[['Food & drinks', 82, '₹1,230 of ₹1,500'], ['Transport', 46, '₹460 of ₹1,000'], ['Shopping', 104, '₹520 of ₹500']].map(([l, p, s]) => (
            <div className="bb" key={l as string}>
              <span className="bb-l">{l}<em>{s}</em></span>
              <span className="bb-track"><span className={`bb-fill ${(p as number) >= 100 ? 'over' : (p as number) >= 80 ? 'near' : ''}`} style={{ width: `${Math.min(100, p as number)}%` }} /></span>
            </div>
          ))}
        </article>
        <article className="bento-card lx-card b-goal">
          <h3>Goals you can see</h3>
          <p>Put money aside for something specific and watch it fill.</p>
          <div className="ring-wrap">
            <svg viewBox="0 0 100 100" width="132" height="132" aria-hidden="true">
              <circle cx="50" cy="50" r="42" className="ring-bg" />
              <circle cx="50" cy="50" r="42" className="ring-arc" strokeDasharray="264" strokeDashoffset={264 * 0.6} transform="rotate(-90 50 50)" />
            </svg>
            <div><b>40%</b><span>Laptop fund</span><em>₹18,000 of ₹45,000</em></div>
          </div>
        </article>
        <article className="bento-card lx-card b-rec">
          <h3>No surprise bills</h3>
          <p>Rent and subscriptions are counted before they land.</p>
          {[['Netflix split', 'Tomorrow', 199], ['Spotify duet', '14 Nov', 149], ['Hostel rent', '1 Dec', 6500]].map(([n, d, a]) => (
            <div className="lc-row" key={n as string}><span>{n}<em>{d}</em></span><b>{rs(a as number)}</b></div>
          ))}
        </article>
      </div>
    </section>
  )
}

/* ============================================================
   SEARCH — merchant marquee that speeds up with your scroll
   ============================================================ */

const QUERIES: { q: string; rows: [string, string, number][] }[] = [
  { q: 'chai', rows: [['Chai + samosa', 'Today', 40], ['Chai + samosa', 'Mon', 35], ['Chai + samosa', '3 Nov', 40]] },
  { q: 'metro', rows: [['Metro recharge', '9 Nov', 200], ['Metro recharge', '28 Oct', 200], ['Metro recharge', '14 Oct', 150]] },
  { q: 'netflix', rows: [['Netflix split', '12 Oct', 199], ['Netflix split', '12 Sep', 199], ['Netflix split', '12 Aug', 199]] },
]

function SearchBox() {
  const [qi, setQi] = useState(0)
  const [typed, setTyped] = useState(QUERIES[0].q)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    let n = 0
    const word = QUERIES[qi].q
    setTyped('')
    const type = window.setInterval(() => {
      n++
      if (!cancelled) setTyped(word.slice(0, n))
      if (n >= word.length) window.clearInterval(type)
    }, 110)
    const next = window.setTimeout(() => setQi((v) => (v + 1) % QUERIES.length), 3600)
    return () => { cancelled = true; window.clearInterval(type); window.clearTimeout(next) }
  }, [qi])
  const done = typed === QUERIES[qi].q
  return (
    <div className="sx-box lx-card">
      <div className="sx-input">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span>{typed}<i className="caret" /></span>
      </div>
      <div className={`sx-rows ${done ? 'on' : ''}`}>
        {QUERIES[qi].rows.map(([n, d, a], i) => (
          <div className="lc-row" key={`${qi}-${i}`} style={{ transitionDelay: `${i * 70}ms` }}><span>{n}<em>{d}</em></span><b>{rs(a)}</b></div>
        ))}
      </div>
    </div>
  )
}

function Search() {
  const root = useRef<HTMLElement>(null)
  useLive(root, 'sx-live', (q) => {
    const tweens = q('.sx-track').map((row, i) =>
      i % 2 === 0
        ? gsap.fromTo(row, { xPercent: 0 }, { xPercent: -50, duration: 46 + i * 6, ease: 'none', repeat: -1 })
        : gsap.fromTo(row, { xPercent: -50 }, { xPercent: 0, duration: 52, ease: 'none', repeat: -1 }))
    const speed = { v: 1 }
    ScrollTrigger.create({
      trigger: root.current, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = Math.min(6, 1 + Math.abs(self.getVelocity()) / 260)
        if (v > speed.v) {
          speed.v = v
          gsap.to(speed, { v: 1, duration: 1.2, ease: 'power3.out', overwrite: true, onUpdate: () => tweens.forEach((t) => t.timeScale(speed.v)) })
        }
      },
    })
  })
  return (
    <section className="sx" ref={root}>
      <div className="sx-marquee" aria-hidden="true">
        {MERCHANTS.map((row, i) => (
          <div className="sx-line" key={i}>
            <div className="sx-track">
              {[...row, ...row].map((m, k) => <span key={k} className="sx-chip">{m}</span>)}
            </div>
          </div>
        ))}
      </div>
      <div className="sx-center">
        <Rise className="lx-h2">Search anything. <span className="coral">Find it fast.</span></Rise>
        <p className="lx-lede">Type a word and every matching expense shows up, with its date and amount.</p>
        <SearchBox />
      </div>
    </section>
  )
}

/* ============================================================
   CHARTS — the same flowing charts as the app
   ============================================================ */

function Charts() {
  return (
    <section className="ch">
      <p className="lx-kicker">Analytics</p>
      <Rise className="lx-h2">Watch the month <span className="coral">move.</span></Rise>
      <div className="ch-grid">
        <article className="lx-card ch-card ch-wide">
          <div className="ch-head">
            <div>
              <h3>This month so far</h3>
              <p>₹744 more than this point last month</p>
            </div>
            <b>₹1,610</b>
          </div>
          <TideChart current={TIDE_NOW} previous={TIDE_PREV} days={30} today={11} height={250} />
          <div className="flow-key">
            <span><i className="k-cur" />This month</span>
            <span><i className="k-prev" />Last month</span>
            <span><i className="k-proj" />At this pace</span>
          </div>
        </article>
        <article className="lx-card ch-card">
          <div className="ch-head">
            <div>
              <h3>How your spending flows</h3>
              <p>Every 3 days, last 30 days</p>
            </div>
          </div>
          <StreamChart series={STREAM} labels={STREAM_LABELS} height={230} />
          <div className="flow-key">
            {STREAM.map((s) => <span key={s.id}><i style={{ background: s.color }} />{s.label}</span>)}
          </div>
        </article>
      </div>
    </section>
  )
}

/* ============================================================
   STEPS — sticky phone, three beats
   ============================================================ */

function ScreenLog() {
  return (
    <div className="scr scr-log">
      <StatusBar />
      <p className="pd-hi">Add expense</p>
      <div className="pd-card log-amt"><span>₹</span><b>40</b></div>
      <div className="log-cats">
        {['Food', 'Transport', 'Study', 'Fun', 'Shopping', 'Living'].map((c, i) => <span key={c} className={i === 0 ? 'on' : ''}>{c}</span>)}
      </div>
      <div className="pd-card log-field"><em>Description</em>Chai + samosa</div>
      <div className="pd-card log-field"><em>Paid with</em>UPI</div>
      <span className="log-save">Save expense</span>
    </div>
  )
}
function ScreenPlan() {
  return (
    <div className="scr">
      <StatusBar />
      <p className="pd-hi">Budgets</p>
      {[['Food & drinks', 82, '₹1,230 of ₹1,500'], ['Transport', 46, '₹460 of ₹1,000'], ['Education', 30, '₹150 of ₹500'], ['Shopping', 100, '₹500 of ₹500']].map(([l, p, s]) => (
        <div className="pd-card" key={l as string}>
          <span className="pd-label">{l}</span>
          <b className="pd-mid">{s}</b>
          <span className="pd-bar"><span className={(p as number) >= 100 ? 'over' : ''} style={{ width: `${p}%` }} /></span>
        </div>
      ))}
    </div>
  )
}
function ScreenReflect() {
  return (
    <div className="scr">
      <StatusBar />
      <p className="pd-hi">Analytics</p>
      <div className="pd-card">
        <span className="pd-label">Daily spending</span>
        <b className="pd-mid">avg ₹109</b>
        <Spark values={[60, 140, 30, 90, 260, 40, 20, 120, 538, 90, 70, 180]} />
      </div>
      <div className="pd-card">
        <span className="pd-label">Monthly savings</span>
        <b className="pd-mid">+₹5,390</b>
        <Spark values={[4200, 4800, 4100, 5390]} />
      </div>
      <div className="pd-card">
        <span className="pd-label">Top category</span>
        <b className="pd-mid">Food & drinks · 38%</b>
      </div>
    </div>
  )
}

const STEPS = [
  { k: '01', t: 'Log', h: 'Add an expense in seconds', p: 'Amount, category, done. Notes and payment method are there when you want them.', S: ScreenLog },
  { k: '02', t: 'Plan', h: 'Give every category a limit', p: 'Budgets fill as you spend, so you see trouble a week before it arrives.', S: ScreenPlan },
  { k: '03', t: 'Reflect', h: 'See where it actually went', p: 'Daily spending, category flow and monthly savings, from 7 days to a year.', S: ScreenReflect },
]

function Steps() {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  useLive(root, 'sp-live', (q, desk) => {
    if (!desk) return
    q('.sp-step').forEach((s, i) => {
      ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setActive(i) })
    })
    gsap.fromTo(q('.sp-progress span')[0], { scaleY: 0 }, { scaleY: 1, ease: 'none', transformOrigin: '50% 0', scrollTrigger: { trigger: q('.sp-steps')[0], start: 'top 55%', end: 'bottom 55%', scrub: true } })
  })
  return (
    <section className="sp" ref={root}>
      <div className="sp-intro">
        <p className="lx-kicker">A new way to keep track</p>
        <Rise className="lx-h2">Log. Plan. <span className="coral">Reflect.</span></Rise>
      </div>
      <div className="sp-grid">
        <div className="sp-phone-col">
          <Phone className="sp-phone">
            {STEPS.map(({ S }, i) => (
              <div key={i} className={`sp-screen ${i === active ? 'on' : ''}`} aria-hidden={i !== active}><S /></div>
            ))}
          </Phone>
        </div>
        <div className="sp-steps">
          <div className="sp-progress" aria-hidden="true"><span /></div>
          {STEPS.map(({ k, t, h, p, S }, i) => (
            <div key={k} className={`sp-step ${i === active ? 'on' : ''}`}>
              <span className="sp-k">{k} · {t}</span>
              <h3>{h}</h3>
              <p>{p}</p>
              <Phone className="sp-inline"><S /></Phone>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ============================================================
   MORE — horizontal shelf
   ============================================================ */


/* ============================================================
   CLOSING + FOOTER
   ============================================================ */

function Closing({ onDemo }: { onDemo: () => void }) {
  return (
    <section className="cl">
      <h2 className="lx-h1 cl-title">
        Start with
        <span className="cl-pill" aria-hidden="true">
          <video src={VALLEY} autoPlay muted loop playsInline preload="none" />
        </span>
        <span className="coral">what you have</span>
      </h2>
      <p className="lx-lede">Free for students. No card, no bank login.</p>
      <div className="h-ctas">
        <Link to="/signup" className="lx-btn lx-btn-coral">Get started</Link>
        <button type="button" className="lx-btn lx-btn-line" onClick={onDemo}>Try the demo</button>
      </div>
      <Tide className="cl-sea" />
    </section>
  )
}


function Footer({ onDemo }: { onDemo: () => void }) {
  return (
    <footer className="ft">
      <div className="ft-brand">
        <LedgerLogo size={26} />
        <span>Ledger</span>
      </div>
      <nav className="ft-links" aria-label="Footer">
        <Link to="/signup">Get started</Link>
        <Link to="/login">Log in</Link>
        <button type="button" onClick={onDemo}>Try the demo</button>
        <Link to="/privacy">Privacy</Link>
      </nav>
      <span className="ft-c">© {new Date().getFullYear()} Ledger</span>
    </footer>
  )
}

export default function Landing() {
  const { demoSignIn } = useApp()
  const navigate = useNavigate()
  useSmoothScroll()
  const runDemo = () => {
    void demoSignIn().then((err) => {
      if (!err) navigate('/app')
    })
  }
  useEffect(() => {
    // Fonts change line breaks; re-measure pins once they are in.
    void document.fonts?.ready.then(() => ScrollTrigger.refresh())
  }, [])

  return (
    <div className="lx">
      <div className="grain" aria-hidden="true" />
      <Nav onDemo={runDemo} />
      <main>
        <Opening onDemo={runDemo} />
        <Hero onDemo={runDemo} />
        <Receipt />
        <Statement />
        <Features />
        <Search />
        <Charts />
        <Steps />
        <Closing onDemo={runDemo} />
      </main>
      <Footer onDemo={runDemo} />
    </div>
  )
}
