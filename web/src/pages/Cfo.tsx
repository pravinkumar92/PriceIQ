/**
 * AI CFO Copilot - context-aware financial assistant grounded in real Stripe data.
 * Answers questions about margin, customers, AI costs and pricing using gpt-4o-mini.
 * Never invents numbers - all answers are derived from /api/cfo/health data.
 */
import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle, AlertTriangle, ArrowRight, Bot, CheckCircle,
  RefreshCw, Send, Sparkles, TrendingDown, TrendingUp, Zap,
} from 'lucide-react'
import { api, ApiError } from '../api'
import { useApp } from '../App'
import { Empty, ErrorBox, Skeleton, Spin, SubNav, pct, usd, usdK, useLoad, targetMargin } from '../ui'

// ─── types ───────────────────────────────────────────────────────────────────

type RecoveryOpp = {
  kind: string; customer: string; customer_id: string | null
  severity: 'critical' | 'warning' | 'info'
  description: string; recovery_cents: number; action: string
}
type PriorityAction = { priority: number; icon: string; action: string; value: string; route: string }
type HealthData = {
  health_score: number; health_label: string
  breakdown: { margin: number; loss_customers: number; payments: number; trend: number }
  mrr_cents: number; billed_cents: number; cost_cents: number; margin_pct: number
  customers: number; loss_customers: number; leak_per_month_cents: number
  recovery_opportunities: RecoveryOpp[]; total_recovery_cents: number
  priority_actions: PriorityAction[]
  top_customers: { id: string; name: string; plan: string; billed_cents: number; cost_cents: number; margin_pct: number; loss: boolean }[]
  by_plan: { plan: string; plan_name: string; customers: number; billed_cents: number; cost_cents: number; margin_pct: number; loss_customers: number }[]
  by_model: [string, number][]
  as_of: number
}

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
  data_points?: string[]
  suggested_action?: string
  confidence?: 'high' | 'medium' | 'low'
  error?: boolean
  ts: number
}

// ─── suggested questions ──────────────────────────────────────────────────────

const SUGGESTED = [
  'Which customers are losing me money?',
  'Why is my gross margin below target?',
  'Which AI models are costing the most?',
  'How much revenue am I leaking per month?',
  'Which customers should I reprice first?',
  'What would happen if AI costs increase 30%?',
]

// ─── health score ring ────────────────────────────────────────────────────────

function HealthRing({ score, label }: { score: number; label: string }) {
  const r = 52, cx = 64, cy = 64, sw = 10
  const circ = 2 * Math.PI * r
  const dash = (circ * score) / 100
  const color = score >= 75 ? 'var(--gain)' : score >= 55 ? 'var(--blue)' : score >= 35 ? 'var(--warn)' : 'var(--loss)'
  return (
    <svg width={128} height={128} viewBox="0 0 128 128" style={{ flexShrink: 0 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--hairline)" strokeWidth={sw} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: 'stroke-dasharray 0.8s ease-out' }}
      />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={26} fontWeight={700} fill="var(--ink)" fontFamily="var(--sans)">{score}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize={11} fill="var(--ink-3)" fontFamily="var(--sans)">{label}</text>
    </svg>
  )
}

// ─── severity badge ───────────────────────────────────────────────────────────

function SevBadge({ sev }: { sev: string }) {
  const cls = sev === 'critical' ? 'loss' : sev === 'warning' ? 'warn' : 'blue'
  return <span className={`tag ${cls}`}>{sev}</span>
}

// ─── chat bubble ──────────────────────────────────────────────────────────────

function Bubble({ msg, go }: { msg: ChatMessage; go: (p: string) => void }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`cfo-bubble ${isUser ? 'cfo-user' : 'cfo-ai'}`}>
      {!isUser && (
        <div className="cfo-ai-icon">
          <Bot size={14} strokeWidth={1.7} />
        </div>
      )}
      <div className="cfo-bubble-body">
        {msg.error ? (
          <div className="cfo-error">{msg.content}</div>
        ) : (
          <>
            <p className="cfo-text">{msg.content}</p>
            {msg.data_points && msg.data_points.length > 0 && (
              <div className="cfo-data-points">
                {msg.data_points.map((dp, i) => (
                  <span key={i} className="cfo-dp"><Zap size={10} strokeWidth={2} /> {dp}</span>
                ))}
              </div>
            )}
            {msg.suggested_action && (
              <div className="cfo-suggestion" onClick={() => {
                if (msg.suggested_action?.includes('Pricing')) go('/models')
                else if (msg.suggested_action?.includes('source')) go('/sources')
              }}>
                <ArrowRight size={12} strokeWidth={2} />
                {msg.suggested_action}
              </div>
            )}
            {msg.confidence && msg.confidence !== 'high' && (
              <span className="cfo-confidence">{msg.confidence} confidence</span>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function Cfo() {
  const { state, go, connect } = useApp()
  const target = targetMargin(state)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [asking, setAsking] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const { data: health, error, loading, reload } = useLoad(
    () => api<HealthData>('/api/cfo/health').catch(e => {
      if (e instanceof ApiError && (e.status === 404 || e.status === 428)) return null
      throw e
    }),
    [state?.account?.id, state?.synced_at]
  )

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // welcome message on first load
  useEffect(() => {
    if (!health || messages.length > 0) return
    setMessages([{
      role: 'assistant',
      content: `Hello! I'm your AI CFO. Your business health score is ${health.health_score}/100 (${health.health_label}). You have ${health.customers} customers, ${pct(health.margin_pct)} gross margin, and ${health.loss_customers > 0 ? `${health.loss_customers} loss-making customer${health.loss_customers > 1 ? 's' : ''} leaking $${(health.leak_per_month_cents / 100).toFixed(0)}/month` : 'all customers are profitable'}. Ask me anything about your revenue, costs or pricing.`,
      data_points: [
        `Revenue: ${usdK(health.billed_cents)} (90d)`,
        `AI Cost: ${usdK(health.cost_cents)} (90d)`,
        `MRR: ${usdK(health.mrr_cents)}`,
      ],
      confidence: 'high',
      ts: Date.now(),
    }])
  }, [health]) // eslint-disable-line react-hooks/exhaustive-deps

  const ask = async (q: string) => {
    if (!q.trim() || asking) return
    const question = q.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', content: question, ts: Date.now() }])
    setAsking(true)
    try {
      const r = await api<{ answer: string; data_points: string[]; suggested_action: string; confidence: string }>(
        '/api/cfo/chat', { method: 'POST', body: { question } }
      )
      setMessages(m => [...m, {
        role: 'assistant',
        content: r.answer,
        data_points: r.data_points,
        suggested_action: r.suggested_action || undefined,
        confidence: r.confidence as 'high' | 'medium' | 'low',
        ts: Date.now(),
      }])
    } catch (e) {
      setMessages(m => [...m, {
        role: 'assistant',
        content: (e as Error).message,
        error: true,
        ts: Date.now(),
      }])
    } finally {
      setAsking(false)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  const nav = (
    <SubNav title="AI CFO Copilot">
      <span className="sub">Grounded in your Stripe data - never invents numbers</span>
      {state?.connected && !state.demo && health && (
        <button className="btn" onClick={reload}>
          <RefreshCw size={14} strokeWidth={1.8} /> Refresh data
        </button>
      )}
    </SubNav>
  )

  if (!state?.connected) return (
    <>
      {nav}
      <div className="page enter">
        <Empty title="Connect Stripe first"
          action={<button className="btn primary big" onClick={connect}>Connect Stripe</button>}>
          The AI CFO reads your real Stripe data to answer financial questions.
        </Empty>
      </div>
    </>
  )

  if (loading) return <>{nav}<div className="page"><Skeleton rows={8} /></div></>
  if (error) return <>{nav}<div className="page"><ErrorBox error={error} retry={reload} /></div></>
  if (!health) return (
    <>
      {nav}
      <div className="page enter">
        <Empty title="No data yet"
          action={<button className="btn primary" onClick={() => go('/')}>Check margin first</button>}>
          Run a margin check so the AI CFO has data to work with.
        </Empty>
      </div>
    </>
  )

  const totalRecovery = health.total_recovery_cents

  return (
    <>
      {nav}
      <div className="page enter cfo-page">

        {/* ── two-column layout ── */}
        <div className="cfo-layout">

          {/* LEFT: intelligence panels */}
          <div className="cfo-left">

            {/* health score */}
            <div className="card pad cfo-health-card">
              <div className="cfo-health-top">
                <HealthRing score={health.health_score} label={health.health_label} />
                <div className="cfo-health-info">
                  <div className="cfo-health-title">Business Health Score</div>
                  <div className="cfo-health-desc">Composite of margin, customer quality, payment health and revenue trend.</div>
                  <div className="cfo-health-breakdown">
                    {[
                      ['Margin', health.breakdown.margin, 40],
                      ['Customers', health.breakdown.loss_customers, 20],
                      ['Payments', health.breakdown.payments, 20],
                      ['Trend', health.breakdown.trend, 20],
                    ].map(([label, val, max]) => (
                      <div key={label as string} className="cfo-breakdown-row">
                        <span className="cfo-breakdown-label">{label}</span>
                        <div className="cfo-breakdown-track">
                          <div className="cfo-breakdown-fill" style={{ width: `${((val as number) / (max as number)) * 100}%` }} />
                        </div>
                        <span className="cfo-breakdown-val">{val}/{max}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {/* KPI row */}
              <div className="cfo-kpis">
                {[
                  { label: 'MRR', value: usdK(health.mrr_cents), icon: TrendingUp, color: 'var(--gain)' },
                  { label: 'Gross Margin', value: pct(health.margin_pct), icon: health.margin_pct >= target ? TrendingUp : TrendingDown, color: health.margin_pct >= target ? 'var(--gain)' : 'var(--loss)' },
                  { label: 'AI Cost (90d)', value: usdK(health.cost_cents), icon: Zap, color: 'var(--warn)' },
                  { label: 'Leaking', value: usdK(health.leak_per_month_cents) + '/mo', icon: AlertTriangle, color: health.leak_per_month_cents > 0 ? 'var(--loss)' : 'var(--gain)' },
                ].map(k => (
                  <div className="cfo-kpi" key={k.label}>
                    <k.icon size={13} strokeWidth={1.8} style={{ color: k.color }} />
                    <div className="cfo-kpi-val">{k.value}</div>
                    <div className="cfo-kpi-label">{k.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* priority actions */}
            <div className="card cfo-actions-card">
              <div className="cfo-section-title">
                <Sparkles size={14} strokeWidth={1.7} /> Priority Actions
              </div>
              {health.priority_actions.map((a, i) => {
                const Icon = a.icon === 'check-circle' ? CheckCircle : a.icon === 'alert-circle' ? AlertCircle : a.icon === 'percent' ? TrendingDown : TrendingDown
                const color = a.icon === 'check-circle' ? 'var(--gain)' : a.icon === 'alert-circle' ? 'var(--loss)' : 'var(--warn)'
                return (
                  <button key={i} className="cfo-action-row" onClick={() => go(a.route)}>
                    <Icon size={15} strokeWidth={1.7} style={{ color, flexShrink: 0 }} />
                    <div className="cfo-action-text">
                      <span className="cfo-action-label">{a.action}</span>
                      <span className="cfo-action-value" style={{ color }}>{a.value}</span>
                    </div>
                    <ArrowRight size={13} strokeWidth={1.7} style={{ color: 'var(--ink-4)', flexShrink: 0 }} />
                  </button>
                )
              })}
            </div>

            {/* recovery opportunities */}
            {health.recovery_opportunities.length > 0 && (
              <div className="card cfo-recovery-card">
                <div className="cfo-section-title">
                  <Zap size={14} strokeWidth={1.7} /> Profit Recovery
                  {totalRecovery > 0 && (
                    <span className="cfo-recovery-total">
                      ~{usdK(Math.round(totalRecovery / 3))}/mo recoverable
                    </span>
                  )}
                </div>
                {health.recovery_opportunities.map((opp, i) => (
                  <div key={i} className="cfo-opp-row">
                    <div className="cfo-opp-top">
                      <span className="cfo-opp-name">{opp.customer}</span>
                      <SevBadge sev={opp.severity} />
                    </div>
                    <div className="cfo-opp-desc">{opp.description}</div>
                    <div className="cfo-opp-action">
                      <ArrowRight size={11} strokeWidth={2} />
                      {opp.action}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* top customers */}
            {health.top_customers.length > 0 && (
              <div className="card cfo-cust-card">
                <div className="cfo-section-title">Top Customers by Revenue</div>
                <table className="ledger" style={{ fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th className="r">Revenue</th>
                      <th className="r">Cost</th>
                      <th className="r">Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {health.top_customers.map(c => (
                      <tr key={c.id}>
                        <td className="name" style={{ fontSize: 13 }}>{c.name}<span className="meta">{c.plan}</span></td>
                        <td className="r num">{usd(c.billed_cents, 0)}</td>
                        <td className="r num muted">{usd(c.cost_cents, 0)}</td>
                        <td className={`r num ${c.loss ? 'loss-t' : c.margin_pct >= target ? 'gain-t' : ''}`}>
                          {c.billed_cents === 0 ? '-' : pct(c.margin_pct)}
                          {c.loss && <span className="tag loss" style={{ marginLeft: 6, fontSize: 10 }}>loss</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* RIGHT: chat */}
          <div className="cfo-right">
            <div className="cfo-chat-card card">
              <div className="cfo-chat-head">
                <Bot size={16} strokeWidth={1.7} style={{ color: 'var(--blue)' }} />
                <span>Ask your CFO anything</span>
                <span className="tag blue" style={{ marginLeft: 'auto', fontSize: 11 }}>Llama 3.1 · Groq</span>
              </div>

              <div className="cfo-messages">
                {messages.map((msg, i) => (
                  <Bubble key={i} msg={msg} go={go} />
                ))}
                {asking && (
                  <div className="cfo-bubble cfo-ai">
                    <div className="cfo-ai-icon"><Bot size={14} strokeWidth={1.7} /></div>
                    <div className="cfo-bubble-body cfo-thinking">
                      <span className="spin" style={{ width: 12, height: 12 }} />
                      Analysing your data…
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* suggested questions */}
              {messages.length <= 1 && (
                <div className="cfo-suggestions">
                  {SUGGESTED.map(q => (
                    <button key={q} className="cfo-suggest-btn" onClick={() => ask(q)}>
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <div className="cfo-input-row">
                <textarea
                  ref={inputRef}
                  className="cfo-input"
                  placeholder="Ask about margin, customers, AI costs, pricing…"
                  value={input}
                  rows={2}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input) }
                  }}
                  disabled={asking}
                />
                <button
                  className="btn primary cfo-send"
                  onClick={() => ask(input)}
                  disabled={asking || !input.trim()}
                  aria-label="Send"
                >
                  {asking ? <Spin /> : <Send size={15} strokeWidth={1.8} />}
                </button>
              </div>
              <p className="cfo-disclaimer">
                All answers are grounded in your Stripe data. Numbers are never invented.
              </p>
            </div>
          </div>
        </div>

        {/* ── plan breakdown ── */}
        {health.by_plan.length > 0 && (
          <div className="section">
            <div className="section-h"><h2>Plan Economics</h2></div>
            <div className="card table-wrap">
              <table className="ledger">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th className="r">Customers</th>
                    <th className="r">Revenue (90d)</th>
                    <th className="r">AI Cost</th>
                    <th className="r">Margin</th>
                    <th className="r">Losing</th>
                  </tr>
                </thead>
                <tbody>
                  {health.by_plan.map(p => (
                    <tr key={p.plan}>
                      <td className="name">{p.plan_name || p.plan}</td>
                      <td className="r num">{p.customers}</td>
                      <td className="r num">{usdK(p.billed_cents)}</td>
                      <td className="r num muted">{usdK(p.cost_cents)}</td>
                      <td className={`r num ${p.margin_pct < target ? 'loss-t' : 'gain-t'}`}>{pct(p.margin_pct)}</td>
                      <td className={`r num ${p.loss_customers ? 'loss-t' : 'muted'}`}>{p.loss_customers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── AI model costs ── */}
        {health.by_model.length > 0 && (
          <div className="section">
            <div className="section-h"><h2>AI Model Cost Breakdown</h2></div>
            <div className="card pad">
              <div className="cfo-models">
                {health.by_model.slice(0, 8).map(([model, cost], i) => {
                  const max = health.by_model[0][1] || 1
                  const pctVal = (cost / max) * 100
                  return (
                    <div key={model} className="cfo-model-row">
                      <span className="cfo-model-name">{model || 'unknown'}</span>
                      <div className="cfo-model-track">
                        <div className="cfo-model-fill" style={{ width: `${pctVal}%`, background: i === 0 ? 'var(--blue)' : i === 1 ? 'var(--warn)' : 'var(--ink-4)' }} />
                      </div>
                      <span className="cfo-model-cost">{usdK(cost)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

      </div>
    </>
  )
}
