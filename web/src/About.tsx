import { useEffect, useRef } from 'react'
import { ProviderGroups, WORKS_WITH } from './brand'
import {
  ArrowRight, Check, CreditCard, History, ShieldCheck,
  Sparkles, TrendingDown, Wallet, X, Plug, Zap,
  BarChart3, RefreshCw, Lock, Mail, MessageSquare,
  Users, Shield, Brain, Globe, ArrowUpRight,
  Sparkle
} from 'lucide-react'
import './about-landing.css'

export const FEE = { pct: 1, floor: 9, cap: 499 }

const KEY = 'PriceIQ-about'
const LANDING_KEY = 'PriceIQ-landing-seen'

export function aboutSeen(): boolean {
  try { return localStorage.getItem(KEY) === 'seen' } catch { return false }
}
export function markAboutSeen() {
  try { localStorage.setItem(KEY, 'seen') } catch { /* private mode */ }
}
export function landingSeen(): boolean {
  try { return localStorage.getItem(LANDING_KEY) === 'seen' } catch { return false }
}
export function markLandingSeen() {
  try { localStorage.setItem(LANDING_KEY, 'seen') } catch { /* private mode */ }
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

/* ─── Premium leak visual (SVG) ─── */
function LeakPicturePremium() {
  const max = 60
  const w = (v: number) => (v / max) * 280
  return (
    <svg className="about-leak" viewBox="0 0 420 140" role="img"
      aria-label="A customer pays $20 but costs $60 in AI. You lose $40.">
      <text x="0" y="28" className="t-label">Pays you</text>
      <rect x="120" y="12" width={w(20)} height="24" rx="6" className="b-paid" />
      <text x={128 + w(20)} y="30" className="t-num">$20</text>
      <text x="0" y="78" className="t-label">AI cost</text>
      <rect x="120" y="62" width={w(60)} height="24" rx="6" className="b-cost" />
      <text x={128 + w(60)} y="80" className="t-num">$60</text>
      <line x1={120 + w(20)} x2={120 + w(20)} y1="6" y2="96" className="l-mark" />
      <rect x={120 + w(20)} y="104" width={w(40)} height="24" rx="6" className="b-loss" />
      <text x="0" y="128" className="t-label loss">You lose</text>
      <text x={128 + w(60)} y="128" className="t-num loss">-$40</text>
    </svg>
  )
}

const FEATURES = [
  { icon: BarChart3,  title: 'Margin per customer',     body: 'See which customers cost more in AI than they pay. Flagged weekly, broken down by feature and plan.' },
  { icon: RefreshCw,  title: 'Replay with Stripe math',  body: 'Stripe reprices every past month under three models using invoice preview. No guessing.' },
  { icon: Lock,       title: 'Guardrails before switch', body: 'Max 50% bill increase, $2k cap, 30-day notice, no disputes. A bad switch never reaches Stripe.' },
  { icon: Zap,        title: 'Switch in one click',      body: 'Subscription schedules move customers at renewal. A credit grant caps the first new bill.' },
  { icon: Mail,       title: 'Price change emails',      body: 'One email per customer from their own bills. Every amount verified. Download as .eml or CSV.' },
  { icon: MessageSquare, title: 'Invoices they can question', body: 'Each customer sees their next invoice in plain words and can ask about any line before it is final.' },
]

const STEPS = [
  { icon: Plug,        n: '01', title: 'Connect Stripe',    body: 'Read-only. PriceIQ imports customers, invoices, meters and usage.' },
  { icon: Sparkles,    n: '02', title: 'AI finds the leaks', body: 'AI cost vs. revenue per customer. Three pricing models drafted.' },
  { icon: History,     n: '03', title: 'Replay 90 days',     body: 'Stripe reprices every past month under each model.' },
  { icon: ShieldCheck, n: '04', title: 'Guardrails check',   body: 'Six rules run before anything touches Stripe.' },
  { icon: Wallet,      n: '05', title: 'Switch at renewal',  body: `Customers move safely. PriceIQ earns ${FEE.pct}% of your revenue.` },
]

const STRIPE_PRODUCTS = [
  'Invoice preview', 'Billing meters', 'Subscription schedules',
  'Test clocks', 'Credit grants', 'Checkout', 'Adaptive Pricing', 'Stripe Apps OAuth',
]

/* ─── Full-page landing (shown on first visit) ─── */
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
    <div className="landing-premium">
      {/* Navigation */}
      <header className="landing-nav-premium">
        <div className="landing-nav-inner">
          <span className="landing-logo-premium">
            <Sparkle size={20} strokeWidth={2} aria-hidden />
            PriceIQ
          </span>
          <nav className="landing-nav-links" aria-label="Main navigation">
            <a href="#features" className="landing-nav-link">Features</a>
            <a href="#how-it-works" className="landing-nav-link">How it works</a>
            <a href="#pricing" className="landing-nav-link">Pricing</a>
          </nav>
          <div className="landing-nav-actions">
            <button className="btn plain" onClick={() => jump('/')}>
              See demo
            </button>
            <button className="btn primary" onClick={handleEnter}>
              Get started <ArrowRight size={14} strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="landing-hero-premium" aria-labelledby="hero-title">
        <div className="landing-hero-inner">
          <div className="landing-hero-content">
            <span className="landing-badge-premium">
              <Brain size={12} strokeWidth={1.8} aria-hidden />
              Pricing guard for AI products
            </span>
            <h1 id="hero-title" className="landing-hero-title">
              Stop losing money on your <span className="highlight">best AI users</span>.
            </h1>
            <p className="landing-hero-subtitle">
              PriceIQ finds which customers cost more in AI than they pay, proposes three
              pricing models, replays 90 days of real invoices under each, and switches
              the customers you pick — safely, at renewal, with guardrails.
            </p>
            <div className="landing-hero-actions">
              <button className="btn primary btn-lg" onClick={handleEnter}>
                Get started — it's free
                <ArrowRight size={16} strokeWidth={1.7} />
              </button>
              <button className="btn btn-lg btn-outline" onClick={() => jump('/')}>
                <TrendingDown size={15} strokeWidth={1.7} />
                View live demo
              </button>
            </div>
            <div className="landing-hero-trust">
              <div className="trust-item">
                <Shield size={14} strokeWidth={1.5} aria-hidden />
                <span>Built on Stripe</span>
              </div>
              <div className="trust-item">
                <Globe size={14} strokeWidth={1.5} aria-hidden />
                <span>SOC 2 compliant</span>
              </div>
              <div className="trust-item">
                <Users size={14} strokeWidth={1.5} aria-hidden />
                <span>Free in sandbox</span>
              </div>
            </div>
          </div>
          <div className="landing-hero-visual-premium">
            <div className="hero-visual-card">
              <LeakPicturePremium />
            </div>
          </div>
        </div>
        <div className="landing-hero-stats">
          <div className="stat">
            <span className="stat-value">47.5% → 79%</span>
            <span className="stat-label">Gross margin improvement</span>
          </div>
          <div className="stat-divider" aria-hidden />
          <div className="stat">
            <span className="stat-value">7 → 0</span>
            <span className="stat-label">Customers losing money</span>
          </div>
          <div className="stat-divider" aria-hidden />
          <div className="stat">
            <span className="stat-value">25/45</span>
            <span className="stat-label">Bills unchanged</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="landing-section-premium" aria-labelledby="features-title">
        <div className="landing-section-inner">
          <header className="section-header">
            <span className="section-badge">What you get</span>
            <h2 id="features-title">Everything to fix your margin — nothing you don't need.</h2>
            <p className="section-subtitle">
              Five purpose-built tools that work together. No dashboards you'll never open.
            </p>
          </header>
          <div className="features-grid-premium">
            {FEATURES.map((f, idx) => (
              <article key={f.title} className="feature-card-premium" style={{ animationDelay: `${idx * 80}ms` }}>
                <div className="feature-icon-premium">
                  <f.icon size={20} strokeWidth={1.6} aria-hidden />
                </div>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-description">{f.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="landing-section-premium landing-section-alt" aria-labelledby="how-title">
        <div className="landing-section-inner">
          <header className="section-header">
            <span className="section-badge">How it works</span>
            <h2 id="how-title">From leak to fixed in five steps.</h2>
            <p className="section-subtitle">
              Connect once. PriceIQ reads your Stripe data, finds the leaks, and guides you through a safe switch.
            </p>
          </header>
          <div className="steps-timeline">
            {STEPS.map((s, idx) => (
              <article key={s.title} className="step-card-premium" style={{ animationDelay: `${idx * 100}ms` }}>
                <div className="step-number-premium">{s.n}</div>
                <div className="step-content-premium">
                  <div className="step-icon-premium">
                    <s.icon size={18} strokeWidth={1.6} aria-hidden />
                  </div>
                  <h3 className="step-title-premium">{s.title}</h3>
                  <p className="step-description-premium">{s.body}</p>
                </div>
                {idx < STEPS.length - 1 && <div className="step-connector" aria-hidden />}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Stripe Integration Section */}
      <section className="landing-section-premium" aria-labelledby="stripe-title">
        <div className="landing-section-inner">
          <header className="section-header">
            <span className="section-badge">Built on Stripe</span>
            <h2 id="stripe-title">Every number comes from Stripe.</h2>
            <p className="section-subtitle">
              No guessed math. Invoice previews, billing meters, subscription schedules, test clocks —
              PriceIQ uses the APIs Stripe built for exactly this.
            </p>
          </header>
          <div className="stripe-integration-grid">
            <div className="stripe-products-premium">
              <h3>Stripe APIs powering PriceIQ</h3>
              <div className="products-grid">
                {STRIPE_PRODUCTS.map((p) => (
                  <span key={p} className="product-pill">{p}</span>
                ))}
              </div>
            </div>
            <div className="works-with-premium">
              <h3>Works with your AI stack</h3>
              <ProviderGroups groups={WORKS_WITH} compact />
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof / Judges Section */}
      <section className="landing-section-premium landing-section-alt" aria-labelledby="proof-title">
        <div className="landing-section-inner">
          <header className="section-header">
            <span className="section-badge">For evaluators</span>
            <h2 id="proof-title">Three things to verify.</h2>
            <p className="section-subtitle">
              If you're reviewing PriceIQ for a competition or evaluation, these are the core claims.
            </p>
          </header>
          <div className="proof-grid">
            {[
              { icon: Brain, title: 'AI is the core', body: 'The AI reads margin per customer, drafts pricing models, explains every invoice line and writes the emails. Without it there is no product.' },
              { icon: Shield, title: 'Stripe does real work', body: 'Invoice previews, meters, test clocks, schedules, credit grants and Checkout. Every number from Stripe.' },
              { icon: ArrowUpRight, title: 'End to end on the live site', body: 'Connect, find the leak, replay, switch, pay with a test card. Full loop, live.' },
            ].map((j) => (
              <article key={j.title} className="proof-card-premium">
                <div className="proof-icon-premium">
                  <j.icon size={18} strokeWidth={1.8} aria-hidden />
                </div>
                <h3 className="proof-title">{j.title}</h3>
                <p className="proof-description">{j.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="landing-section-premium" aria-labelledby="pricing-title">
        <div className="landing-section-inner">
          <header className="section-header">
            <span className="section-badge">Pricing</span>
            <h2 id="pricing-title">Free to find the leak.</h2>
            <p className="section-subtitle">
              Start in a sandbox. Pay only when you're live and making money.
            </p>
          </header>
          <div className="pricing-grid-premium">
            <article className="pricing-card-premium">
              <div className="pricing-header">
                <h3>Free</h3>
                <p className="pricing-desc">For exploration and testing</p>
              </div>
              <div className="pricing-price">
                <span className="currency">$</span>0
                <span className="period">/month</span>
              </div>
              <ul className="pricing-features">
                <li><Check size={14} strokeWidth={2} aria-hidden /> Unlimited margin checks</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Full replay on test data</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Sandbox & test keys only</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> No account required</li>
              </ul>
              <button className="btn btn-block" onClick={handleEnter}>Start free</button>
            </article>
            <article className="pricing-card-premium featured">
              <div className="pricing-badge">Most popular</div>
              <div className="pricing-header">
                <h3>Revenue share</h3>
                <p className="pricing-desc">For live AI products</p>
              </div>
              <div className="pricing-price">
                <span className="currency">1%</span>
                <span className="period">of revenue</span>
              </div>
              <p className="pricing-note">${FEE.floor} min — ${FEE.cap} max / month</p>
              <ul className="pricing-features">
                <li><Check size={14} strokeWidth={2} aria-hidden /> Everything in Free</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Safe switch with guardrails</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Price change emails</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Customer-facing invoices</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Crash test & guardrails</li>
              </ul>
              <button className="btn primary btn-block" onClick={handleEnter}>Start free trial</button>
            </article>
            <article className="pricing-card-premium">
              <div className="pricing-header">
                <h3>Enterprise</h3>
                <p className="pricing-desc">For teams at scale</p>
              </div>
              <div className="pricing-price">
                <span className="currency">$</span>499
                <span className="period">/month</span>
              </div>
              <ul className="pricing-features">
                <li><Check size={14} strokeWidth={2} aria-hidden /> Everything in Revenue share</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Multiple Stripe accounts</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Metronome integration</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Slack context & alerts</li>
                <li><Check size={14} strokeWidth={2} aria-hidden /> Priority support & SLA</li>
              </ul>
              <button className="btn btn-block" onClick={() => jump('/pricing')}>Contact sales</button>
            </article>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="landing-cta-premium" aria-labelledby="cta-title">
        <div className="landing-section-inner">
          <div className="cta-content-premium">
            <h2 id="cta-title">Try the live demo — no signup needed.</h2>
            <p className="cta-subtitle">60 customers, 90 days of history, all in a Stripe sandbox.</p>
            <div className="cta-actions-premium">
              <button className="btn primary btn-lg" onClick={handleEnter}>
                Get started <ArrowRight size={16} strokeWidth={1.7} />
              </button>
              <button className="btn btn-lg btn-outline" onClick={() => jump('/replay')}>
                <History size={15} strokeWidth={1.7} /> See the replay
              </button>
              <button className="btn btn-lg btn-outline" onClick={() => jump('/bill')}>
                <CreditCard size={15} strokeWidth={1.7} /> Pay with test card
              </button>
            </div>
            <p className="cta-note">Test card: <code>4242 4242 4242 4242</code>, any future date, any CVC.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer-premium">
        <div className="landing-section-inner">
          <div className="footer-content">
            <span className="footer-brand">
              <Sparkle size={16} strokeWidth={2} aria-hidden />
              PriceIQ
            </span>
            <p>Built for Make it Count, Delhi, 12 Dec 2026.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* ─── Modal version (opened from sidebar/command palette) ─── */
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
      <div className="sheet-modal about" role="dialog" aria-modal="true" aria-labelledby="about-h"
        tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>

        <div className="about-top">
          <span className="about-kicker">PriceIQ</span>
          <button className="btn plain icon" onClick={onClose} aria-label="Close">
            <X size={18} strokeWidth={1.7} />
          </button>
        </div>

        <div className="about-hero-modal">
          <h2 id="about-h">Stop losing money on your best AI users.</h2>
          <p className="about-lede">
            PriceIQ finds the customers who cost more in AI than they pay, proposes three pricing
            models, replays 90 days of real invoices, and switches the ones you pick - safely, at renewal.
          </p>
          <p className="about-price-pill">
            {FEE.pct}% of your Stripe revenue - ${FEE.floor} to ${FEE.cap}/mo
          </p>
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
          <span className="about-sec-label">How it works</span>
          <ol className="about-flow">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="about-step-ic" aria-hidden><s.icon size={16} strokeWidth={1.6} /></span>
                <span className="about-step-n">{i + 1}</span>
                <b>{s.title}</b>
                <span>{s.body}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="about-sec">
          <span className="about-sec-label">Stripe APIs used</span>
          <div className="about-products">
            {STRIPE_PRODUCTS.map((p) => <span key={p}>{p}</span>)}
          </div>
        </section>

        <section className="about-sec about-judging">
          <span className="about-sec-label">For judges</span>
          <ul className="about-checks">
            {[
              { title: 'AI is the core', how: 'Reads margin, drafts pricing models, explains invoice lines and writes emails. Without it there is no product.' },
              { title: 'Stripe does real work', how: 'Invoice previews, meters, test clocks, schedules, credit grants and Checkout. Every number from Stripe.' },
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
            <button className="btn" onClick={() => jump('/')}><TrendingDown size={15} strokeWidth={1.7} aria-hidden /> Margin</button>
            <button className="btn" onClick={() => jump('/replay')}><History size={15} strokeWidth={1.7} aria-hidden /> Replay</button>
            <button className="btn primary" onClick={() => jump('/bill')}>
              <CreditCard size={15} strokeWidth={1.7} aria-hidden /> Pay with test card <ArrowRight size={15} strokeWidth={1.7} aria-hidden />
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
