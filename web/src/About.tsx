import { useEffect, useRef } from 'react'
import { ProviderGroups, WORKS_WITH } from './brand'
import {
  ArrowRight, Check, CreditCard, History, ShieldCheck,
  Sparkles, TrendingDown, Wallet, X, Plug, Zap,
  BarChart3, RefreshCw, Lock, Mail, MessageSquare
} from 'lucide-react'

export const FEE = { pct: 1, floor: 9, cap: 499 }

const KEY = 'PriceIQ-about'
export function aboutSeen(): boolean {
  try { return localStorage.getItem(KEY) === 'seen' } catch { return false }
}
export function markAboutSeen() {
  try { localStorage.setItem(KEY, 'seen') } catch { /* private mode */ }
}

function LeakPicture() {
  const max = 60
  const w = (v: number) => (v / max) * 180
  return (
    <svg className="about-leak" viewBox="0 0 340 112" role="img"
      aria-label="A customer pays $20 but costs $60 in AI. You lose $40.">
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
  {
    icon: BarChart3,
    title: 'Margin per customer',
    body: 'See exactly which customers cost more in AI than they pay. Flagged weekly, broken down by feature and plan.',
  },
  {
    icon: RefreshCw,
    title: 'Replay with real Stripe math',
    body: 'PriceIQ asks Stripe to reprice every past month under three new models using invoice preview. No guessing.',
  },
  {
    icon: Lock,
    title: 'Guardrails before every switch',
    body: 'Max 50% bill increase, $2k cap, 30-day notice, no customers with disputes. A bad switch never reaches Stripe.',
  },
  {
    icon: Zap,
    title: 'Switch in one click',
    body: 'Subscription schedules move customers at renewal. A credit grant caps the first new bill automatically.',
  },
  {
    icon: Mail,
    title: 'Price change emails',
    body: 'One email per customer, drafted from their own bills. Every amount verified. Download as .eml or CSV.',
  },
  {
    icon: MessageSquare,
    title: 'Invoices customers can question',
    body: 'Each customer sees their next invoice in plain words and can ask about any line before it is final.',
  },
]

const STEPS = [
  { icon: Plug,        title: 'Connect Stripe',         body: 'Read-only. PriceIQ imports customers, invoices, meters and usage.' },
  { icon: Sparkles,    title: 'AI finds the leaks',      body: 'AI cost vs. revenue per customer. Three pricing models drafted.' },
  { icon: History,     title: 'Replay 90 days',          body: 'Stripe reprices every past month under each model.' },
  { icon: ShieldCheck, title: 'Guardrails check',        body: 'Six rules run before anything touches Stripe.' },
  { icon: Wallet,      title: 'Switch at renewal',       body: `Customers move safely. PriceIQ earns ${FEE.pct}% of your revenue.` },
]

const STRIPE_PRODUCTS = [
  'Invoice preview', 'Billing meters', 'Subscription schedules',
  'Test clocks', 'Credit grants', 'Checkout', 'Adaptive Pricing', 'Stripe Apps OAuth',
]

export default function About({ onClose, go }: { onClose: () => void; go: (path: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    markAboutSeen()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    ref.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const jump = (p: string) => { onClose(); go(p) }

  return (
    <div className="scrim about-scrim" onClick={onClose}>
      <div
        className="sheet-modal about"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-h"
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="about-top">
          <span className="about-kicker">PriceIQ</span>
          <button className="btn plain icon" onClick={onClose} aria-label="Close">
            <X size={18} strokeWidth={1.7} />
          </button>
        </div>

        {/* hero */}
        <div className="about-hero">
          <h2 id="about-h">Stop losing money on your best AI users.</h2>
          <p className="about-lede">
            PriceIQ finds which customers cost more in AI than they pay, proposes three
            new pricing models, replays 90 days of real invoices under each one, and
            switches the customers you pick - safely, at renewal, with guardrails.
          </p>
          <div className="about-hero-actions">
            <button className="btn primary large" onClick={() => jump('/')}>
              See the margin <ArrowRight size={15} strokeWidth={1.7} aria-hidden />
            </button>
            <button className="btn large" onClick={() => jump('/replay')}>
              <History size={15} strokeWidth={1.7} aria-hidden /> See the replay
            </button>
          </div>
          <p className="about-price-pill">
            Free to find the leak - then {FEE.pct}% of your Stripe revenue, ${FEE.floor} to ${FEE.cap}/mo
          </p>
        </div>

        {/* the problem */}
        <section className="about-sec about-problem">
          <div>
            <span className="about-sec-label">The problem</span>
            <h3>Your Stripe dashboard doesn't show AI cost.</h3>
            <p>
              AI products pay per model call. A customer on a $20/mo plan can burn
              $60 of tokens in a month. You lose money on your most active users and
              Stripe shows no warning.
            </p>
          </div>
          <LeakPicture />
        </section>

        {/* features grid */}
        <section className="about-sec">
          <span className="about-sec-label">What you get</span>
          <div className="about-features">
            {FEATURES.map((f) => (
              <div className="about-feature-card" key={f.title}>
                <span className="about-feature-icon">
                  <f.icon size={18} strokeWidth={1.6} />
                </span>
                <b>{f.title}</b>
                <span>{f.body}</span>
              </div>
            ))}
          </div>
        </section>

        {/* how it works */}
        <section className="about-sec">
          <span className="about-sec-label">How it works</span>
          <ol className="about-flow">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="about-step-ic" aria-hidden>
                  <s.icon size={16} strokeWidth={1.6} />
                </span>
                <span className="about-step-n">{i + 1}</span>
                <b>{s.title}</b>
                <span>{s.body}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* stripe products */}
        <section className="about-sec">
          <span className="about-sec-label">Stripe APIs used</span>
          <div className="about-products">
            {STRIPE_PRODUCTS.map((p) => (
              <span key={p}>{p}</span>
            ))}
          </div>
        </section>

        {/* works with */}
        <section className="about-sec">
          <span className="about-sec-label">Works with</span>
          <ProviderGroups groups={WORKS_WITH} compact />
        </section>

        {/* cta */}
        <section className="about-sec about-try">
          <span className="about-sec-label">Try it now</span>
          <h3>Live demo - no signup needed.</h3>
          <p className="about-sub">
            The demo runs pipwick, a fictional AI coding assistant. 60 customers, 90 days of history, all in a Stripe sandbox.
          </p>
          <div className="about-try-row">
            <button className="btn" onClick={() => jump('/')}>
              <TrendingDown size={15} strokeWidth={1.7} aria-hidden /> Margin
            </button>
            <button className="btn" onClick={() => jump('/replay')}>
              <History size={15} strokeWidth={1.7} aria-hidden /> Replay
            </button>
            <button className="btn primary" onClick={() => jump('/bill')}>
              <CreditCard size={15} strokeWidth={1.7} aria-hidden /> Pay with test card <ArrowRight size={15} strokeWidth={1.7} aria-hidden />
            </button>
          </div>
          <p className="about-card">
            Test card: <code className="inline">4242 4242 4242 4242</code>, any future date, any CVC.
          </p>
        </section>

        {/* judging criteria - subtle */}
        <section className="about-sec about-judging">
          <span className="about-sec-label">For judges</span>
          <ul className="about-checks">
            <li>
              <Check size={15} strokeWidth={2} aria-hidden />
              <div>
                <b>AI is the core</b>
                <span>The AI reads margin per customer, drafts pricing models, explains every invoice line and writes the emails. Without it there is no product.</span>
              </div>
            </li>
            <li>
              <Check size={15} strokeWidth={2} aria-hidden />
              <div>
                <b>Stripe does real work</b>
                <span>Invoice previews, meters, tiered prices, test clocks, subscription schedules, credit grants and Checkout. Every number comes from Stripe.</span>
              </div>
            </li>
            <li>
              <Check size={15} strokeWidth={2} aria-hidden />
              <div>
                <b>End to end on the live site</b>
                <span>Connect Stripe, find the leak, replay, switch, pay the fee with a test card. The full loop runs live.</span>
              </div>
            </li>
          </ul>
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
