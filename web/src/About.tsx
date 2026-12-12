import { useEffect, useRef } from 'react'
import { ProviderGroups, WORKS_WITH } from './brand'
import {
  ArrowRight, Check, CreditCard, History, ShieldCheck,
  Sparkles, TrendingDown, Wallet, X, Plug, Zap,
  BarChart3, RefreshCw, Lock, Mail, MessageSquare
} from 'lucide-react'
import './about-landing.css'

export const FEE = { pct: 1, floor: 9, cap: 499 }

const KEY = 'PriceIQ-about'
const LANDING_KEY = 'PriceIQ-landing-seen'

export function aboutSeen(): boolean {
  try { return localStorage.getItem(KEY) === 'seen' } catch { return false }
}
export function markAboutSeen() {
  try { localStorage.setItem(KEY, 'seen') } catch { }
}
export function landingSeen(): boolean {
  try { return sessionStorage.getItem(LANDING_KEY) === 'seen' } catch { return false }
}
export function markLandingSeen() {
  try { sessionStorage.setItem(LANDING_KEY, 'seen') } catch { }
}

function LeakPicture() {
  const max = 60
  const w = (v: number) => (v / max) * 180
  return (
    <svg className="about-leak" viewBox="0 0 340 112" role="img" aria-label="A customer pays $20 but costs $60 in AI.">
      <text x="0" y="22" className="t-label">Pays you</text>
      <rect x="100" y="8" width={w(20)} height="20" rx="4" className="b-paid" />
      <text x={108 + w(20)} y="23" className="t-num">$20</text>
      <text x="0" y="62" className="t-label">AI cost</text>
      <rect x="100" y="48" width={w(60)} height="20" rx="4" className="b-cost" />
      <text x={108 + w(60)} y="63" className="t-num">$60</text>
      <line x1={100 + w(20)} x2={100 + w(20)} y1="4" y2="76" className="l-mark" />
      <rect x={100 + w(20)} y="84" width={w(40)} height="20" rx="4" className="b-loss" />
      <text x="0" y="99" className="t-label loss">You lose</text>
      <text x={108 + w(60)} y="99" className="t-num loss">-$40</text>
    </svg>
  )
}

const FEATURES = [
  { icon: BarChart3,     title: 'Margin per customer',       body: 'See which customers cost more in AI than they pay. Flagged weekly, broken down by feature and plan.' },
  { icon: RefreshCw,     title: 'Replay with Stripe math',   body: 'Stripe reprices every past month under three models using invoice preview. No guessing.' },
  { icon: Lock,          title: 'Guardrails before switch',  body: 'Max 50% bill increase, $2k cap, 30-day notice, no disputes. A bad switch never reaches Stripe.' },
  { icon: Zap,           title: 'Switch in one click',       body: 'Subscription schedules move customers at renewal. A credit grant caps the first new bill.' },
  { icon: Mail,          title: 'Price change emails',       body: 'One email per customer from their own bills. Every amount verified. Download as .eml or CSV.' },
  { icon: MessageSquare, title: 'Invoices they can question',body: 'Each customer sees their next invoice in plain words and can ask about any line before it is final.' },
]

const STEPS = [
  { icon: Plug,        n: '01', title: 'Connect Stripe',    body: 'Read-only. PriceIQ imports customers, invoices, meters and usage.' },
  { icon: Sparkles,    n: '02', title: 'AI finds the leaks', body: 'AI cost vs. revenue per customer. Three pricing models drafted.' },
  { icon: History,     n: '03', title: 'Replay 90 days',    body: 'Stripe reprices every past month under each model.' },
  { icon: ShieldCheck, n: '04', title: 'Guardrails check',  body: 'Six rules run before anything touches Stripe.' },
  { icon: Wallet,      n: '05', title: 'Switch at renewal', body: `Customers move safely. PriceIQ earns ${FEE.pct}% of your revenue.` },
]

const STRIPE_PRODUCTS = [
  'Invoice preview', 'Billing meters', 'Subscription schedules',
  'Test clocks', 'Credit grants', 'Checkout', 'Adaptive Pricing', 'Stripe Apps OAuth',
]

/* Wave background SVG */
function WaveBg() {
  return (
    <div className="landing-bg">
      <svg className="landing-wave" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="wg1" cx="80%" cy="30%" r="60%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wg2" cx="90%" cy="75%" r="55%">
            <stop offset="0%" stopColor="#ec4899" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wg3" cx="72%" cy="52%" r="50%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wg4" cx="85%" cy="18%" r="40%">
            <stop offset="0%" stopColor="#eab308" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="#18181b" />
        <rect width="1440" height="900" fill="url(#wg4)" />
        <rect width="1440" height="900" fill="url(#wg1)" />
        <rect width="1440" height="900" fill="url(#wg2)" />
        <rect width="1440" height="900" fill="url(#wg3)" />
        <path d="M600,0 Q950,180 1440,120 L1440,0 Z" fill="rgba(249,115,22,0.12)" />
        <path d="M800,80 Q1150,320 1440,380 L1440,80 Z" fill="rgba(168,85,247,0.1)" />
        <path d="M700,180 Q1080,460 1440,560 L1440,280 Z" fill="rgba(236,72,153,0.09)" />
      </svg>
      <div className="landing-bg-overlay" />
    </div>
  )
}

/* ── Full-page landing ── */
export function Landing({ onEnter, go }: { onEnter: () => void; go: (path: string) => void }) {
  useEffect(() => {
    document.body.style.overflow = 'auto'
    return () => { document.body.style.overflow = '' }
  }, [])

  const handleEnter = () => {
    markLandingSeen()
    markAboutSeen()
    onEnter()
  }
  const jump = (p: string) => { handleEnter(); go(p) }

  return (
    <div className="landing">
      <WaveBg />

      {/* nav */}
      <header className="landing-nav">
        <span className="landing-logo">PriceIQ</span>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button className="btn landing-cta-sec" onClick={() => jump('/')}>Live demo</button>
          <button className="btn primary" onClick={handleEnter}>
            Get started <ArrowRight size={15} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      {/* hero - full viewport height with wave bg */}
      <section className="landing-hero landing-hero-wave">
        <div className="landing-hero-content">
          <span className="landing-badge">Pricing guard for AI products</span>
          <h1>Stop losing money<br />on your best AI users.</h1>
          <p className="landing-hero-sub">
            PriceIQ finds which customers cost more in AI than they pay, proposes
            three pricing models, replays 90 days of real invoices, and switches
            the ones you pick - safely, at renewal, with guardrails.
          </p>
          <div className="landing-hero-actions">
            <button className="btn primary landing-cta" onClick={handleEnter}>
              Get started - it's free <ArrowRight size={16} strokeWidth={1.7} />
            </button>
            <button className="btn landing-cta-sec" onClick={() => jump('/')}>
              <TrendingDown size={15} strokeWidth={1.7} /> See live demo
            </button>
          </div>
          <p className="landing-hero-note">
            {FEE.pct}% of your Stripe revenue - ${FEE.floor} to ${FEE.cap}/mo
          </p>
        </div>
        <div className="landing-hero-card">
          <div className="hero-metric-card">
            <span className="hero-metric-label">Customer paying</span>
            <span className="hero-metric-value hero-metric-paid">$20 / mo</span>
          </div>
          <div className="hero-metric-card">
            <span className="hero-metric-label">AI cost they burn</span>
            <span className="hero-metric-value hero-metric-cost">$60 / mo</span>
          </div>
          <div className="hero-metric-card hero-metric-loss-card">
            <span className="hero-metric-label">You lose every month</span>
            <span className="hero-metric-value hero-metric-loss">-$40 / mo</span>
          </div>
          <p className="hero-card-note">PriceIQ finds every customer like this and fixes it.</p>
        </div>
      </section>

      {/* features */}
      <section className="landing-sec">
        <div className="landing-sec-inner">
          <span className="landing-label">What you get</span>
          <h2>Everything to fix your margin.</h2>
          <div className="landing-features">
            {FEATURES.map((f) => (
              <div className="landing-feature" key={f.title}>
                <span className="landing-feature-icon"><f.icon size={20} strokeWidth={1.5} /></span>
                <div>
                  <b>{f.title}</b>
                  <span>{f.body}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how it works */}
      <section className="landing-sec landing-sec-alt">
        <div className="landing-sec-inner">
          <span className="landing-label">How it works</span>
          <h2>From leak to fixed in five steps.</h2>
          <div className="landing-steps">
            {STEPS.map((s) => (
              <div className="landing-step" key={s.title}>
                <div className="landing-step-head">
                  <span className="landing-step-icon"><s.icon size={18} strokeWidth={1.5} /></span>
                  <span className="landing-step-n">{s.n}</span>
                </div>
                <b>{s.title}</b>
                <span>{s.body}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* stripe */}
      <section className="landing-sec">
        <div className="landing-sec-inner landing-stripe-sec">
          <div>
            <span className="landing-label">Built on Stripe</span>
            <h2>Every number comes from Stripe.</h2>
            <p>No guessed math. Invoice previews, billing meters, subscription schedules, test clocks.</p>
            <div className="landing-pills">
              {STRIPE_PRODUCTS.map((p) => <span key={p}>{p}</span>)}
            </div>
          </div>
          <div>
            <span className="landing-label">Works with</span>
            <ProviderGroups groups={WORKS_WITH} compact />
          </div>
        </div>
      </section>

      {/* for judges */}
      <section className="landing-sec landing-sec-alt">
        <div className="landing-sec-inner">
          <span className="landing-label">For judges</span>
          <h2>Three things to check.</h2>
          <div className="landing-judging">
            {[
              { title: 'AI is the core', body: 'The AI reads margin per customer, drafts pricing models, explains every invoice line and writes emails. Without it there is no product.' },
              { title: 'Stripe does real work', body: 'Invoice previews, meters, tiered prices, test clocks, subscription schedules, credit grants and Checkout. Every number from Stripe.' },
              { title: 'End to end on the live site', body: 'Connect Stripe, find the leak, replay, switch, pay the fee with a test card. Full loop, live.' },
            ].map((j) => (
              <div className="landing-judge-card" key={j.title}>
                <Check size={18} strokeWidth={2} />
                <div><b>{j.title}</b><span>{j.body}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* pricing */}
      <section className="landing-sec">
        <div className="landing-sec-inner landing-pricing-sec">
          <span className="landing-label">Pricing</span>
          <h2>Free to find the leak.</h2>
          <div className="landing-pricing-cards">
            <div className="landing-pricing-card">
              <b>Free</b>
              <span className="landing-price">$0</span>
              <span>Unlimited margin checks and replays. No account needed for sandbox keys.</span>
            </div>
            <div className="landing-pricing-card featured">
              <b>Revenue share</b>
              <span className="landing-price">1% of revenue</span>
              <span>${FEE.floor} min - ${FEE.cap} max/mo. Guardrails, switch, invoices included.</span>
            </div>
            <div className="landing-pricing-card">
              <b>Enterprise</b>
              <span className="landing-price">from $499/mo</span>
              <span>Slack context, multiple Stripe accounts, Metronome, priority support.</span>
            </div>
          </div>
        </div>
      </section>

      {/* bottom CTA */}
      <section className="landing-cta-sec">
        <div className="landing-sec-inner landing-cta-inner">
          <h2>Try the live demo - no signup needed.</h2>
          <p>60 customers, 90 days of history, all in a Stripe sandbox.</p>
          <div className="landing-cta-row">
            <button className="btn primary landing-cta" onClick={handleEnter}>
              Get started <ArrowRight size={16} strokeWidth={1.7} />
            </button>
            <button className="btn landing-cta-sec" onClick={() => jump('/replay')}>
              <History size={15} strokeWidth={1.7} /> See the replay
            </button>
            <button className="btn landing-cta-sec" onClick={() => jump('/bill')}>
              <CreditCard size={15} strokeWidth={1.7} /> Pay with test card
            </button>
          </div>
          <p className="landing-card-note">Test card: <code>4242 4242 4242 4242</code>, any future date, any CVC.</p>
        </div>
      </section>

      <footer className="landing-footer">
        <span>PriceIQ - Built for Make it Count, Delhi, 12 Dec 2026.</span>
      </footer>
    </div>
  )
}

/* ── Modal About (sidebar / command palette) ── */
export default function About({ onClose, go }: { onClose: () => void; go: (path: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    markAboutSeen()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    ref.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [onClose])
  const jump = (p: string) => { onClose(); go(p) }

  return (
    <div className="scrim about-scrim" onClick={onClose}>
      <div className="sheet-modal about" role="dialog" aria-modal="true" aria-labelledby="about-h"
        tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="about-top">
          <span className="about-kicker">PriceIQ</span>
          <button className="btn plain icon" onClick={onClose} aria-label="Close"><X size={18} strokeWidth={1.7} /></button>
        </div>
        <div className="about-hero-modal">
          <h2 id="about-h">Stop losing money on your best AI users.</h2>
          <p className="about-lede">PriceIQ finds the customers who cost more in AI than they pay, proposes three pricing models, replays 90 days of real invoices, and switches the ones you pick - safely, at renewal.</p>
          <p className="about-price-pill">{FEE.pct}% of your Stripe revenue - ${FEE.floor} to ${FEE.cap}/mo</p>
        </div>
        <section className="about-sec">
          <span className="about-sec-label">What you get</span>
          <div className="about-features">
            {FEATURES.map((f) => (
              <div className="about-feature-card" key={f.title}>
                <span className="about-feature-icon"><f.icon size={18} strokeWidth={1.6} /></span>
                <b>{f.title}</b>
                <span>{f.body}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="about-sec about-problem">
          <div>
            <span className="about-sec-label">The problem</span>
            <h3>Your Stripe dashboard doesn't show AI cost.</h3>
            <p>A customer on a $20/mo plan can burn $60 of tokens. You lose money on your most active users.</p>
          </div>
          <LeakPicture />
        </section>
        <section className="about-sec">
          <span className="about-sec-label">Stripe APIs used</span>
          <div className="about-products">{STRIPE_PRODUCTS.map((p) => <span key={p}>{p}</span>)}</div>
        </section>
        <section className="about-sec about-judging">
          <span className="about-sec-label">For judges</span>
          <ul className="about-checks">
            {[
              { title: 'AI is the core', how: 'Reads margin, drafts pricing models, explains invoice lines and writes emails.' },
              { title: 'Stripe does real work', how: 'Invoice previews, meters, test clocks, schedules, credit grants and Checkout.' },
              { title: 'End to end on the live site', how: 'Connect, find the leak, replay, switch, pay with a test card. Full loop, live.' },
            ].map((p) => (
              <li key={p.title}>
                <Check size={15} strokeWidth={2} aria-hidden />
                <div><b>{p.title}</b><span>{p.how}</span></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="about-sec about-try">
          <span className="about-sec-label">Try it now</span>
          <div className="about-try-row">
            <button className="btn" onClick={() => jump('/')}><TrendingDown size={15} strokeWidth={1.7} /> Margin</button>
            <button className="btn" onClick={() => jump('/replay')}><History size={15} strokeWidth={1.7} /> Replay</button>
            <button className="btn primary" onClick={() => jump('/bill')}>
              <CreditCard size={15} strokeWidth={1.7} /> Pay with test card <ArrowRight size={15} strokeWidth={1.7} />
            </button>
          </div>
          <p className="about-card">Test card: <code className="inline">4242 4242 4242 4242</code>, any future date, any CVC.</p>
        </section>
        <footer className="about-foot">
          <span>Built for Make it Count, Delhi, 12 Dec 2026.</span>
        </footer>
      </div>
    </div>
  )
}

export function AboutBanner({ onOpen, onDismiss }: { onOpen: () => void; onDismiss: () => void }) {
  return (
    <div className="about-bar" role="region" aria-label="About PriceIQ">
      <div className="about-bar-in">
        <Sparkles size={15} strokeWidth={1.7} aria-hidden />
        <span><b>New here?</b> What PriceIQ does, in 30 seconds.</span>
        <button className="btn small" onClick={onOpen}>Read it</button>
        <button className="btn plain icon small" onClick={onDismiss} aria-label="Hide this">
          <X size={15} strokeWidth={1.7} />
        </button>
      </div>
    </div>
  )
}
