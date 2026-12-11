import { useMemo, useState } from 'react'
import {
  AlertTriangle, ArrowDown, ArrowUp, Cpu, DollarSign,
  Minus, Percent, RefreshCw, TrendingDown, TrendingUp, Users,
} from 'lucide-react'
import { api, type AnalysisResponse } from '../api'
import { useApp } from '../App'
import { Empty, ErrorBox, Skeleton, Spin, SubNav, ago, flag, pct, usd, usdK, useLoad, targetMargin } from '../ui'

// ─── types ───────────────────────────────────────────────────────────────────

type DailyPoint = {
  date: string; ts: number
  cost_cents: number; tokens: number
  revenue_cents: number; profit_cents: number; margin_pct: number
}
type ModelEntry  = { model: string; cost_cents: number; tokens: number; pct: number }
type CustomerEntry = {
  customer: string; name: string; plan: string
  revenue_cents: number; cost_cents: number; profit_cents: number
  margin_pct: number; tokens: number; loss: boolean; sub_status: string; country: string
}
type Totals = {
  revenue_cents: number; cost_cents: number; profit_cents: number
  margin_pct: number; tokens: number; customers: number; loss_customers: number
}
type AnalyticsData = {
  days: number; from: number; to: number
  daily: DailyPoint[]
  by_model: ModelEntry[]; by_feature: unknown[]; by_customer: CustomerEntry[]
  totals: Totals; prev_totals: Totals
}

// ─── SVG chart primitives ─────────────────────────────────────────────────────

const W = 600, CHART_H = 180
const PAD = { t: 12, r: 12, b: 28, l: 52 }
const iW = W - PAD.l - PAD.r

function yRange(vals: number[]): [number, number] {
  const mn = Math.min(0, ...vals), mx = Math.max(1, ...vals)
  return [mn, mx]
}
function yTicks(mn: number, mx: number): number[] {
  const step = (mx - mn) / 4
  return [0, 1, 2, 3, 4].map(i => mn + step * i)
}
function fmtY(v: number, money: boolean): string {
  if (!money) return v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(Math.round(v))
  const d = Math.abs(v) / 100
  if (d >= 10000) return `$${(d / 1000).toFixed(0)}k`
  if (d >= 100)   return `$${d.toFixed(0)}`
  return `$${d.toFixed(0)}`
}

type S = { label: string; color: string; values: number[]; dashed?: boolean }

function LineChart({ series, labels, money = true, norm, h = CHART_H }: {
  series: S[]; labels: string[]; money?: boolean; norm?: number; h?: number
}) {
  const iH = h - PAD.t - PAD.b
  const n = labels.length
  if (n < 2) return <p className="chart-empty">Not enough data</p>

  const all = series.flatMap(s => s.values).concat(norm ?? [])
  const [mn, mx] = yRange(all)
  const range = mx - mn || 1

  const cx = (i: number) => PAD.l + (i / (n - 1)) * iW
  const cy = (v: number) => PAD.t + (1 - (v - mn) / range) * iH
  const ticks = yTicks(mn, mx)
  const xStep = Math.ceil(n / 7)

  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="chart-svg" style={{ background: 'transparent', display: 'block', width: '100%', height: 'auto' }}>
      {/* grid lines */}
      {ticks.map((t, i) => (
        <line key={i} x1={PAD.l} x2={W - PAD.r} y1={cy(t)} y2={cy(t)} stroke="var(--hairline)" strokeWidth={1} />
      ))}
      {/* y axis labels */}
      {ticks.map((t, i) => (
        <text key={i} x={PAD.l - 6} y={cy(t) + 4} textAnchor="end" fontSize={10} fill="var(--ink-4)" fontFamily="var(--sans)">
          {fmtY(t, money)}
        </text>
      ))}
      {/* norm line */}
      {norm !== undefined && (
        <>
          <line x1={PAD.l} x2={W - PAD.r} y1={cy(norm)} y2={cy(norm)} stroke="var(--ink-4)" strokeWidth={1} strokeDasharray="4 3" />
          <text x={W - PAD.r + 3} y={cy(norm) + 4} fontSize={10} fill="var(--ink-4)" fontFamily="var(--sans)">{norm}%</text>
        </>
      )}
      {/* series */}
      {series.map(s => (
        <polyline key={s.label}
          points={s.values.map((v, i) => `${cx(i)},${cy(v)}`).join(' ')}
          fill="none" stroke={s.color} strokeWidth={2}
          strokeDasharray={s.dashed ? '5 3' : undefined}
          strokeLinecap="round" strokeLinejoin="round"
        />
      ))}
      {/* x labels */}
      {labels.map((l, i) => (i % xStep === 0 || i === n - 1) && (
        <text key={i} x={cx(i)} y={h - 4} textAnchor="middle" fontSize={10} fill="var(--ink-4)" fontFamily="var(--sans)">{l}</text>
      ))}
      {/* end dots */}
      {series.map(s => (
        <circle key={s.label + 'd'} cx={cx(n - 1)} cy={cy(s.values[n - 1] ?? 0)} r={3} fill={s.color} />
      ))}
    </svg>
  )
}

function BarChart({ series, labels, money = true, h = CHART_H }: {
  series: S[]; labels: string[]; money?: boolean; h?: number
}) {
  const iH = h - PAD.t - PAD.b
  const n = labels.length
  if (n === 0) return <p className="chart-empty">No data</p>

  const all = series.flatMap(s => s.values)
  const mx = Math.max(1, ...all)
  const ticks = yTicks(0, mx)
  const gW = iW / n
  const bW = Math.max(2, gW * 0.65)
  const xStep = Math.ceil(n / 7)

  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="chart-svg" style={{ background: 'transparent', display: 'block', width: '100%', height: 'auto' }}>
      {ticks.map((t, i) => {
        const yy = PAD.t + (1 - t / mx) * iH
        return <line key={i} x1={PAD.l} x2={W - PAD.r} y1={yy} y2={yy} stroke="var(--hairline)" strokeWidth={1} />
      })}
      {ticks.map((t, i) => {
        const yy = PAD.t + (1 - t / mx) * iH
        return <text key={i} x={PAD.l - 6} y={yy + 4} textAnchor="end" fontSize={10} fill="var(--ink-4)" fontFamily="var(--sans)">{fmtY(t, money)}</text>
      })}
      {labels.map((lbl, i) => {
        const cx = PAD.l + i * gW + gW / 2
        const sw = bW / Math.max(1, series.length)
        return (
          <g key={lbl + i}>
            {series.map((s, si) => {
              const v = s.values[i] ?? 0
              const bH = Math.max(0, (v / mx) * iH)
              return (
                <rect key={s.label}
                  x={cx - bW / 2 + si * sw} y={PAD.t + iH - bH}
                  width={Math.max(1, sw - 1)} height={bH}
                  fill={s.color} rx={2}
                />
              )
            })}
          </g>
        )
      })}
      {labels.map((l, i) => (i % xStep === 0 || i === n - 1) && (
        <text key={i} x={PAD.l + i * gW + gW / 2} y={h - 4} textAnchor="middle" fontSize={10} fill="var(--ink-4)" fontFamily="var(--sans)">{l}</text>
      ))}
    </svg>
  )
}

function DonutChart({ segs }: { segs: { label: string; value: number; color: string }[] }) {
  const total = segs.reduce((s, x) => s + x.value, 0) || 1
  const R = 58, cx = 80, cy = 80, sw = 20
  let angle = -Math.PI / 2
  return (
    <svg viewBox="0 0 160 160" width={160} height={160} style={{ background: 'transparent', flexShrink: 0 }}>
      {segs.map(seg => {
        const sweep = (seg.value / total) * 2 * Math.PI
        if (sweep < 0.02) { angle += sweep; return null }
        const x1 = cx + R * Math.cos(angle), y1 = cy + R * Math.sin(angle)
        angle += sweep
        const x2 = cx + R * Math.cos(angle), y2 = cy + R * Math.sin(angle)
        const large = sweep > Math.PI ? 1 : 0
        return (
          <path key={seg.label}
            d={`M ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2}`}
            fill="none" stroke={seg.color} strokeWidth={sw} strokeLinecap="butt"
          />
        )
      })}
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={18} fontWeight={700} fill="var(--ink)" fontFamily="var(--sans)">{segs.length}</text>
      <text x={cx} y={cy + 17} textAnchor="middle" fontSize={10} fill="var(--ink-3)" fontFamily="var(--sans)">models</text>
    </svg>
  )
}

function Spark({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return <svg viewBox="0 0 80 30" width={80} height={30} style={{ background: 'transparent' }} />
  const mn = Math.min(...values), mx = Math.max(...values), range = mx - mn || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 78 + 1},${28 - ((v - mn) / range) * 24 + 1}`).join(' ')
  return (
    <svg viewBox="0 0 80 30" width="100%" height={30} style={{ background: 'transparent', display: 'block' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 10 }}>
      {items.map(it => (
        <span key={it.label} style={{ display: 'inline-flex', alignItems: 'center', fontSize: 12, color: 'var(--ink-3)', fontWeight: 500 }}>
          <svg width={20} height={10} style={{ marginRight: 5, background: 'transparent' }}>
            <line x1={0} y1={5} x2={20} y2={5} stroke={it.color} strokeWidth={2} strokeDasharray={it.dashed ? '4 2' : undefined} />
          </svg>
          {it.label}
        </span>
      ))}
    </div>
  )
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function changePct(cur: number, prev: number): number | null {
  if (!prev) return null
  return ((cur - prev) / Math.abs(prev)) * 100
}

function Badge({ cur, prev, invert = false }: { cur: number; prev: number; invert?: boolean }) {
  const ch = changePct(cur, prev)
  if (ch === null) return null
  const good = invert ? ch < 0 : ch > 0
  const Icon = ch > 0 ? ArrowUp : ArrowDown
  return (
    <span className={`kpi-change ${good ? 'positive' : 'negative'}`}>
      <Icon size={10} strokeWidth={2.5} />
      {Math.abs(ch).toFixed(1)}%
    </span>
  )
}

const MODEL_COLORS = ['var(--blue)', 'var(--gain)', 'var(--warn)', '#8b5cf6', '#ec4899', '#14b8a6']

type SortKey = 'revenue_cents' | 'cost_cents' | 'profit_cents' | 'margin_pct' | 'tokens'
type CustFilter = 'all' | 'profitable' | 'losing' | 'at_risk'

// ─── page ─────────────────────────────────────────────────────────────────────

export default function Analytics() {
  const { state, go, connect, toast } = useApp()
  const target = targetMargin(state)
  const [days, setDays] = useState(30)
  const [sortKey, setSortKey] = useState<SortKey>('profit_cents')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [custFilter, setCustFilter] = useState<CustFilter>('all')
  const [syncing, setSyncing] = useState(false)

  const accountId = state?.account?.id
  const syncedAt  = state?.synced_at

  const { data, error, loading, reload } = useLoad(
    () => api<AnalyticsData>(`/api/analytics/daily?days=${days}`),
    [days, accountId, syncedAt]
  )
  const analysis = useLoad(
    () => api<AnalysisResponse>('/api/analysis').catch(() => null),
    [accountId, syncedAt]
  )

  const filteredCusts = useMemo(() => {
    return (data?.by_customer ?? [])
      .filter(c => custFilter === 'losing' ? c.loss
        : custFilter === 'profitable' ? !c.loss && c.margin_pct >= target
        : custFilter === 'at_risk' ? !c.loss && c.margin_pct < target
        : true)
      .sort((a, b) => {
        const diff = (a[sortKey] as number) - (b[sortKey] as number)
        return sortDir === 'asc' ? diff : -diff
      })
  }, [data?.by_customer, custFilter, sortKey, sortDir, target])

  const doSync = async () => {
    setSyncing(true)
    try { await api('/api/sync', { method: 'POST' }); reload(); analysis.reload(); toast('Synced') }
    catch (e) { toast((e as Error).message) }
    finally { setSyncing(false) }
  }

  // ── nav ───────────────────────────────────────────────────────────────────
  const nav = (
    <SubNav title="Revenue Intelligence">
      {data && <span className="sub">Updated {ago(data.to)}</span>}
      {state?.connected && !state.demo && (
        <button className="btn" onClick={doSync} disabled={syncing}>
          {syncing ? <Spin /> : <RefreshCw size={14} strokeWidth={1.8} />}
          {syncing ? 'Syncing…' : 'Refresh'}
        </button>
      )}
    </SubNav>
  )

  // ── guards ────────────────────────────────────────────────────────────────
  if (!state?.connected) return (
    <>
      {nav}
      <div className="page enter">
        <Empty title="Connect Stripe first"
          action={<button className="btn primary big" onClick={connect}>Connect Stripe</button>}>
          Connect a Stripe sandbox to view revenue intelligence.
        </Empty>
      </div>
    </>
  )
  if (loading) return <>{nav}<div className="page"><Skeleton rows={12} /></div></>
  if (error)   return <>{nav}<div className="page"><ErrorBox error={error} retry={reload} /></div></>
  if (!data)   return (
    <>
      {nav}
      <div className="page enter">
        <Empty title="No analytics data yet"
          action={<button className="btn primary" onClick={() => go('/')}>Check margin first</button>}>
          Run a margin check to generate analytics data.
        </Empty>
      </div>
    </>
  )

  // ── derived values ────────────────────────────────────────────────────────
  const { daily, totals, prev_totals, by_model, by_customer } = data
  const labels = daily.map(d => d.date)
  const avgRev  = totals.customers > 0 ? totals.revenue_cents / totals.customers : 0
  const pAvgRev = totals.customers > 0 ? prev_totals.revenue_cents / totals.customers : 0

  // linear forecast (last 7 pts → next 5)
  const fcRevenue = (() => {
    const pts = daily.slice(-7)
    if (pts.length < 3) return { actual: daily.map(d => d.revenue_cents), forecast: [], fLabels: labels }
    const n = pts.length, sumX = pts.reduce((s, _, i) => s + i, 0), sumY = pts.reduce((s, p) => s + p.revenue_cents, 0)
    const sumXY = pts.reduce((s, p, i) => s + i * p.revenue_cents, 0), sumXX = pts.reduce((s, _, i) => s + i * i, 0)
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1)
    const intercept = (sumY - slope * sumX) / n
    const extra = Array.from({ length: 5 }, (_, i) => Math.max(0, intercept + slope * (pts.length + i)))
    return {
      actual: daily.map(d => d.revenue_cents),
      forecast: [...daily.map(d => d.revenue_cents), ...extra],
      fLabels: [...labels, ...Array.from({ length: 5 }, (_, i) => `+${i + 1}d`)],
    }
  })()

  // cost anomalies (>30% spike)
  const anomalies = daily.slice(1).flatMap((d, i) => {
    const prev = daily[i].cost_cents
    if (prev > 0 && d.cost_cents > prev * 1.3)
      return [{ date: d.date, spike: ((d.cost_cents / prev - 1) * 100).toFixed(0) }]
    return []
  }).slice(0, 3)

  // cost 7-day forecast
  const last7 = daily.slice(-7).map(d => d.cost_cents)
  const costSlope = (() => {
    if (last7.length < 3) return 0
    const n = last7.length, sumX = n*(n-1)/2, sumY = last7.reduce((s,v)=>s+v,0)
    const sumXY = last7.reduce((s,v,i)=>s+i*v,0), sumXX = n*(n-1)*(2*n-1)/6
    return (n*sumXY - sumX*sumY) / (n*sumXX - sumX*sumX || 1)
  })()
  const cost7d  = last7.length ? Math.max(0, last7[last7.length-1] + costSlope*7)  : 0
  const cost30d = last7.length ? Math.max(0, last7[last7.length-1] + costSlope*30) : 0

  // customer table
  const sortBy = (k: SortKey) => {
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(k); setSortDir('desc') }
  }
  const SortIco = ({ k }: { k: SortKey }) =>
    sortKey === k ? (sortDir === 'asc' ? <ArrowUp size={11}/> : <ArrowDown size={11}/>) : <Minus size={11} className="faint"/>

  // leakage
  const leaks = by_customer.filter(c => c.loss).sort((a,b) => a.profit_cents - b.profit_cents)

  // recommendations
  const recs = by_customer.filter(c => c.loss).slice(0,5).map(c => {
    const needed = c.cost_cents / (1 - target/100)
    const incPct = c.revenue_cents > 0 ? ((needed - c.revenue_cents) / c.revenue_cents)*100 : 100
    return { ...c, needed, incPct }
  })

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <>
      {nav}
      <div className="page enter analytics-page">

        {/* period selector */}
        <div className="period-bar">
          <span className="sub" style={{ fontWeight: 600, color: 'var(--ink-3)' }}>Period</span>
          <div className="seg">
            {([7, 30, 90] as const).map(d => (
              <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{d}d</button>
            ))}
          </div>
          {daily.length === 0 && (
            <span className="tag warn" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <AlertTriangle size={11}/> No cost events in this period
            </span>
          )}
          <span className="sub" style={{ marginLeft: 'auto', fontSize: 12 }}>
            Revenue is approximated from monthly Stripe invoices
          </span>
        </div>

        {/* KPI cards */}
        <div className="kpi-grid">
          {[
            { label: 'Total Revenue',       icon: DollarSign,  val: usdK(totals.revenue_cents),   cur: totals.revenue_cents,    prev: prev_totals.revenue_cents,    spark: daily.map(d=>d.revenue_cents), color: 'var(--blue)' },
            { label: 'AI Cost',             icon: Cpu,         val: usdK(totals.cost_cents),      cur: totals.cost_cents,       prev: prev_totals.cost_cents,       spark: daily.map(d=>d.cost_cents),    color: 'var(--loss)', inv: true },
            { label: 'Gross Profit',        icon: TrendingUp,  val: usdK(totals.profit_cents),    cur: totals.profit_cents,     prev: prev_totals.profit_cents,     spark: daily.map(d=>d.profit_cents),  color: 'var(--gain)' },
            { label: 'Gross Margin',        icon: Percent,     val: pct(totals.margin_pct),       cur: totals.margin_pct,       prev: prev_totals.margin_pct,       spark: daily.map(d=>d.margin_pct),    color: totals.margin_pct >= target ? 'var(--gain)' : 'var(--loss)' },
            { label: 'Customers',           icon: Users,       val: String(totals.customers),     cur: totals.customers,        prev: totals.customers,             spark: daily.map(()=>totals.customers), color: 'var(--blue)' },
            { label: 'Avg Rev / Customer',  icon: DollarSign,  val: usd(avgRev,0),               cur: avgRev,                  prev: pAvgRev,                      spark: daily.map(d=>totals.customers>0?d.revenue_cents/totals.customers:0), color: 'var(--blue)' },
            { label: 'Revenue Growth',      icon: TrendingUp,  val: prev_totals.revenue_cents>0 ? pct(changePct(totals.revenue_cents,prev_totals.revenue_cents)??0,true) : 'N/A', cur: totals.revenue_cents, prev: prev_totals.revenue_cents, spark: daily.map(d=>d.revenue_cents), color: 'var(--gain)' },
            { label: 'AI Cost Growth',      icon: TrendingDown,val: prev_totals.cost_cents>0 ? pct(changePct(totals.cost_cents,prev_totals.cost_cents)??0,true) : 'N/A', cur: totals.cost_cents, prev: prev_totals.cost_cents, spark: daily.map(d=>d.cost_cents), color: 'var(--loss)', inv: true },
          ].map(k => (
            <div className="card kpi-card" key={k.label}>
              <div className="kpi-header">
                <span className="kpi-label"><k.icon size={12} strokeWidth={2} style={{ color: k.color }}/> {k.label}</span>
                <Badge cur={k.cur} prev={k.prev} invert={k.inv} />
              </div>
              <div className="kpi-value" style={{ color: k.color === 'var(--loss)' && k.cur < 0 ? 'var(--loss)' : 'var(--ink)' }}>{k.val}</div>
              <div className="kpi-prev">prev {days}d: {typeof k.prev === 'number' ? (k.label.includes('Margin') ? pct(k.prev) : usdK(k.prev)) : '-'}</div>
              <Spark values={k.spark} color={k.color} />
            </div>
          ))}
        </div>

        {/* period comparison */}
        <div className="card pad compare-section" style={{ marginTop: 16 }}>
          <div className="chart-title" style={{ marginBottom: 12 }}>Current {days}d vs Previous {days}d</div>
          <div className="compare-grid">
            {[
              { label: 'Revenue',     cur: totals.revenue_cents,  prev: prev_totals.revenue_cents,  fmt: usdK },
              { label: 'AI Cost',     cur: totals.cost_cents,     prev: prev_totals.cost_cents,     fmt: usdK, inv: true },
              { label: 'Gross Profit',cur: totals.profit_cents,   prev: prev_totals.profit_cents,   fmt: usdK },
              { label: 'Margin',      cur: totals.margin_pct,     prev: prev_totals.margin_pct,     fmt: (v:number)=>pct(v) },
            ].map(item => {
              const diff = item.cur - item.prev
              const ch = changePct(item.cur, item.prev)
              const good = item.inv ? diff < 0 : diff > 0
              return (
                <div className="compare-card card" key={item.label}>
                  <div className="compare-label">{item.label}</div>
                  <div className="compare-cur">{item.fmt(item.cur)}</div>
                  <div className={`compare-diff ${ch === null ? '' : good ? 'positive' : 'negative'}`}>
                    {ch !== null && (diff > 0 ? <ArrowUp size={11}/> : <ArrowDown size={11}/>)}
                    {ch !== null ? `${Math.abs(ch).toFixed(1)}% (${diff>=0?'+':''}${item.fmt(diff)})` : 'No prior data'}
                  </div>
                  <div className="compare-prev">prev: {item.fmt(item.prev)}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Revenue & Cost Trends */}
        <div className="section">
          <div className="section-h"><h2>Revenue &amp; Cost Trends</h2></div>
          <div className="chart-grid">
            <div className="card pad">
              <div className="chart-title">Daily Revenue</div>
              <Legend items={[{ label: 'Revenue', color: 'var(--blue)' }]} />
              <LineChart series={[{ label: 'Revenue', color: 'var(--blue)', values: daily.map(d=>d.revenue_cents) }]} labels={labels} />
            </div>
            <div className="card pad">
              <div className="chart-title">Daily AI Cost</div>
              <Legend items={[{ label: 'AI Cost', color: 'var(--loss)' }]} />
              <LineChart series={[{ label: 'AI Cost', color: 'var(--loss)', values: daily.map(d=>d.cost_cents) }]} labels={labels} />
            </div>
            <div className="card pad">
              <div className="chart-title">Daily Gross Profit</div>
              <Legend items={[{ label: 'Profit', color: 'var(--gain)' }]} />
              <LineChart series={[{ label: 'Profit', color: 'var(--gain)', values: daily.map(d=>d.profit_cents) }]} labels={labels} />
            </div>
            <div className="card pad">
              <div className="chart-title">Daily Profit Margin %</div>
              <Legend items={[{ label: 'Margin %', color: 'var(--blue)' }, { label: `${target}% target`, color: 'var(--ink-4)', dashed: true }]} />
              <LineChart series={[{ label: 'Margin', color: 'var(--blue)', values: daily.map(d=>d.margin_pct) }]} labels={labels} money={false} norm={target} />
            </div>
            {/* Revenue vs AI Cost - full width */}
            <div className="card pad" style={{ gridColumn: '1 / -1' }}>
              <div className="chart-title">Revenue vs AI Cost Comparison</div>
              <Legend items={[{ label: 'Revenue', color: 'var(--blue)' }, { label: 'AI Cost', color: 'var(--loss)' }]} />
              <LineChart
                series={[
                  { label: 'Revenue', color: 'var(--blue)',  values: daily.map(d=>d.revenue_cents) },
                  { label: 'AI Cost', color: 'var(--loss)',  values: daily.map(d=>d.cost_cents) },
                ]}
                labels={labels} h={220}
              />
            </div>
          </div>
        </div>

        {/* AI Cost Intelligence */}
        <div className="section">
          <div className="section-h"><h2>AI Cost Intelligence</h2></div>

          {anomalies.length > 0 && (
            <div className="analytics-alerts">
              {anomalies.map((a, i) => (
                <div className="analytics-alert" key={i}>
                  <AlertTriangle size={14} style={{ color: 'var(--warn)', flexShrink: 0 }} />
                  <span>Cost spike on <b>{a.date}</b>: +{a.spike}% above prior day</span>
                  <span className="tag warn">Anomaly</span>
                </div>
              ))}
            </div>
          )}

          <div className="chart-grid" style={{ marginTop: anomalies.length ? 12 : 16 }}>
            {/* model donut */}
            <div className="card pad">
              <div className="chart-title">AI Model Cost Breakdown</div>
              {by_model.length === 0 ? (
                <div className="chart-empty">No model cost data yet</div>
              ) : (
                <div className="model-cost-layout">
                  <DonutChart segs={by_model.slice(0,6).map((m,i) => ({ label: m.model, value: m.cost_cents, color: MODEL_COLORS[i%MODEL_COLORS.length] }))} />
                  <div className="model-cost-bars">
                    {by_model.slice(0,6).map((m,i) => (
                      <div key={m.model} className="model-bar-row">
                        <span className="model-bar-dot" style={{ background: MODEL_COLORS[i%MODEL_COLORS.length] }} />
                        <span className="model-bar-name">{m.model || 'unknown'}</span>
                        <div className="model-bar-track"><div className="model-bar-fill" style={{ width: `${m.pct}%`, background: MODEL_COLORS[i%MODEL_COLORS.length] }} /></div>
                        <span className="model-bar-pct">{m.pct.toFixed(1)}%</span>
                        <span className="model-bar-val">{usdK(m.cost_cents)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* token consumption */}
            <div className="card pad">
              <div className="chart-title">Daily Token Consumption</div>
              <Legend items={[{ label: 'Tokens', color: 'var(--blue)' }]} />
              <BarChart series={[{ label: 'Tokens', color: 'var(--blue)', values: daily.map(d=>d.tokens) }]} labels={labels} money={false} />
            </div>

            {/* cost forecast */}
            <div className="card pad">
              <div className="chart-title">AI Cost Forecast</div>
              <div className="forecast-grid">
                <div className="forecast-card">
                  <div className="forecast-label">7-day forecast</div>
                  <div className="forecast-value">{usdK(cost7d)}</div>
                  <div className="forecast-note">linear trend, last 7 days</div>
                </div>
                <div className="forecast-card">
                  <div className="forecast-label">30-day forecast</div>
                  <div className="forecast-value">{usdK(cost30d)}</div>
                  <div className="forecast-note">extrapolated</div>
                </div>
              </div>
              {costSlope > 0 && (
                <div className="analytics-alert" style={{ marginTop: 10 }}>
                  <TrendingUp size={13} style={{ color: 'var(--warn)', flexShrink: 0 }} />
                  <span>AI cost trending up {usdK(Math.round(costSlope))}/day</span>
                </div>
              )}
            </div>

            {/* actual vs forecast */}
            <div className="card pad">
              <div className="chart-title">Actual vs Forecasted Revenue</div>
              <Legend items={[{ label: 'Actual', color: 'var(--blue)' }, { label: 'Forecast', color: 'var(--ink-3)', dashed: true }]} />
              <LineChart
                series={[
                  { label: 'Actual',   color: 'var(--blue)',   values: fcRevenue.actual },
                  { label: 'Forecast', color: 'var(--ink-3)',  values: fcRevenue.forecast, dashed: true },
                ]}
                labels={fcRevenue.fLabels}
              />
            </div>
          </div>
        </div>

        {/* Usage vs Billed (from analysis windows) */}
        {analysis.data?.analysis && (
          <div className="section">
            <div className="section-h"><h2>Usage vs Billed (90-day windows)</h2></div>
            <div className="card pad">
              <Legend items={[{ label: 'Billed', color: 'var(--blue)' }, { label: 'AI Cost', color: 'var(--loss)' }]} />
              <BarChart
                series={[
                  { label: 'Billed',  color: 'var(--blue)', values: analysis.data.analysis.billed_by_window ?? [] },
                  { label: 'AI Cost', color: 'var(--loss)', values: analysis.data.analysis.cost_by_window ?? [] },
                ]}
                labels={(analysis.data.analysis.windows ?? []).map(w => w.label.split(' to ')[0])}
              />
            </div>
          </div>
        )}

        {/* Customer Profitability */}
        <div className="section">
          <div className="section-h">
            <div>
              <h2>Customer Profitability Intelligence</h2>
              <p>{by_customer.length} customers - 90-day data from last Stripe sync</p>
            </div>
            <div className="chips">
              {([
                ['all',        'All',        by_customer.length],
                ['profitable', 'Profitable', by_customer.filter(c=>!c.loss&&c.margin_pct>=target).length],
                ['at_risk',    'At risk',    by_customer.filter(c=>!c.loss&&c.margin_pct<target).length],
                ['losing',     'Losing',     by_customer.filter(c=>c.loss).length],
              ] as [CustFilter,string,number][]).map(([k,lbl,cnt]) => (
                <button key={k} className={'chip'+(custFilter===k?' on':'')} onClick={()=>setCustFilter(k)}>
                  {lbl}<span className="n">{cnt}</span>
                </button>
              ))}
            </div>
          </div>

          {by_customer.length > 0 && (
            <div className="card pad" style={{ marginBottom: 14 }}>
              <div className="chart-title">Top 20 by Profit</div>
              <BarChart
                series={[{ label: 'Profit', color: 'var(--blue)', values: [...by_customer].sort((a,b)=>b.profit_cents-a.profit_cents).slice(0,20).map(c=>Math.max(0,c.profit_cents)) }]}
                labels={[...by_customer].sort((a,b)=>b.profit_cents-a.profit_cents).slice(0,20).map(c=>c.name.slice(0,8))}
              />
            </div>
          )}

          <div className="card table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th className="r" style={{cursor:'pointer'}} onClick={()=>sortBy('revenue_cents')}>Revenue <SortIco k="revenue_cents"/></th>
                  <th className="r" style={{cursor:'pointer'}} onClick={()=>sortBy('cost_cents')}>AI Cost <SortIco k="cost_cents"/></th>
                  <th className="r" style={{cursor:'pointer'}} onClick={()=>sortBy('profit_cents')}>Profit <SortIco k="profit_cents"/></th>
                  <th className="r" style={{cursor:'pointer'}} onClick={()=>sortBy('margin_pct')}>Margin <SortIco k="margin_pct"/></th>
                  <th className="r" style={{cursor:'pointer'}} onClick={()=>sortBy('tokens')}>Tokens <SortIco k="tokens"/></th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredCusts.length === 0 && (
                  <tr><td colSpan={7} className="muted" style={{padding:28,textAlign:'center'}}>No customers in this filter.</td></tr>
                )}
                {filteredCusts.map(c => (
                  <tr key={c.customer}>
                    <td className="name">{c.name}<span className="meta">{flag(c.country)} {c.plan}</span></td>
                    <td className="r num">{usd(c.revenue_cents,0)}</td>
                    <td className="r num muted">{usd(c.cost_cents,0)}</td>
                    <td className={'r num '+(c.profit_cents<0?'loss-t':'gain-t')}>{usd(c.profit_cents,0)}</td>
                    <td className={'r num '+(c.margin_pct<target?'loss-t':c.margin_pct>=60?'gain-t':'')}>
                      {c.revenue_cents===0?'-':pct(c.margin_pct)}
                    </td>
                    <td className="r num muted">{c.tokens.toLocaleString()}</td>
                    <td>
                      {c.loss && <span className="tag loss">Losing {usd(c.cost_cents-c.revenue_cents,0)}</span>}
                      {!c.loss && c.margin_pct<target && <span className="tag warn">At risk</span>}
                      {!c.loss && c.margin_pct>=target && <span className="tag gain">Healthy</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Revenue Leakage */}
        {leaks.length > 0 && (
          <div className="section">
            <div className="section-h"><div><h2>Revenue Leakage Detection</h2><p>Customers where AI cost exceeds revenue.</p></div></div>
            <div className="card table-wrap">
              <table className="ledger">
                <thead><tr><th>Customer</th><th className="r">Revenue</th><th className="r">AI Cost</th><th className="r">Monthly Leak</th><th>Severity</th><th>Action</th></tr></thead>
                <tbody>
                  {leaks.map(c => {
                    const leak = c.cost_cents - c.revenue_cents
                    const mo = Math.round(leak/3)
                    const sev = mo>10000?'loss':mo>2000?'warn':'blue'
                    const sevLbl = mo>10000?'Critical':mo>2000?'Warning':'Minor'
                    const incPct = c.revenue_cents>0 ? Math.ceil(((c.cost_cents/(1-target/100))-c.revenue_cents)/c.revenue_cents*100) : 100
                    return (
                      <tr key={c.customer}>
                        <td className="name">{c.name}<span className="meta">{c.plan}</span></td>
                        <td className="r num">{usd(c.revenue_cents,0)}</td>
                        <td className="r num loss-t">{usd(c.cost_cents,0)}</td>
                        <td className="r num loss-t">~{usd(mo,0)}/mo</td>
                        <td><span className={`tag ${sev}`}>{sevLbl}</span></td>
                        <td className="muted" style={{fontSize:13}}>Increase by {incPct}% → {target}% margin</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pricing Recommendations */}
        {recs.length > 0 && (
          <div className="section">
            <div className="section-h"><div><h2>Smart Pricing Recommendations</h2><p>Target margin: {target}% - based on 90-day actual data.</p></div></div>
            <div className="rec-cards">
              {recs.map(c => (
                <div className="card pad rec-card-analytics" key={c.customer}>
                  <div className="rec-header">
                    <div><div style={{fontWeight:600}}>{c.name}</div><div className="sub">{c.plan}</div></div>
                    <span className="tag loss">Losing {usd(c.cost_cents-c.revenue_cents,0)}</span>
                  </div>
                  <div className="rec-body">
                    <div className="rec-line"><span className="muted">Current (90d)</span><span className="num">{usd(c.revenue_cents,0)}</span></div>
                    <div className="rec-line"><span className="muted">AI cost</span><span className="num loss-t">{usd(c.cost_cents,0)}</span></div>
                    <div className="rec-line"><span className="muted">Needed at {target}%</span><span className="num gain-t">{usd(c.needed,0)}</span></div>
                  </div>
                  <div className="rec-action">
                    <span className="tag blue">Increase by {Math.ceil(c.incPct)}% → projected {target}% margin</span>
                    <span className="muted" style={{fontSize:12}}>+{usd(c.needed-c.revenue_cents,0)} savings</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Daily Insights */}
        {(() => {
          const ins: { good: boolean; text: string }[] = []
          if (daily.length >= 2) {
            const last = daily[daily.length-1], prev = daily[daily.length-2]
            if (last.revenue_cents > prev.revenue_cents) ins.push({ good: true,  text: `Revenue increased on ${last.date} (+${usd(last.revenue_cents-prev.revenue_cents,0)})` })
            if (last.cost_cents > last.revenue_cents && last.revenue_cents > 0) ins.push({ good: false, text: `AI cost exceeded revenue on ${last.date} - ${usd(last.cost_cents-last.revenue_cents,0)} in the red` })
            if (last.cost_cents > prev.cost_cents * 1.3) ins.push({ good: false, text: `AI cost spiked on ${last.date}: +${((last.cost_cents/prev.cost_cents-1)*100).toFixed(0)}% above prior day` })
          }
          if (prev_totals.revenue_cents > 0) {
            const rg = changePct(totals.revenue_cents,prev_totals.revenue_cents)??0
            const cg = changePct(totals.cost_cents,prev_totals.cost_cents)??0
            if (cg > rg+10) ins.push({ good: false, text: `AI cost growing ${cg.toFixed(1)}% while revenue grew only ${rg.toFixed(1)}% - margin under pressure` })
            if (rg > 10) ins.push({ good: true, text: `Strong revenue growth: +${rg.toFixed(1)}% vs the previous ${days} days` })
          }
          if (totals.margin_pct >= target) ins.push({ good: true,  text: `Gross margin ${pct(totals.margin_pct)} is above your ${target}% target` })
          else ins.push({ good: false, text: `Gross margin ${pct(totals.margin_pct)} is below your ${target}% target - consider a price review` })
          if (totals.loss_customers > 0) ins.push({ good: false, text: `${totals.loss_customers} customer${totals.loss_customers>1?'s are':' is'} unprofitable` })

          if (!ins.length) return null
          return (
            <div className="section">
              <div className="section-h"><h2>Daily Business Insights</h2></div>
              <div className="insights-list">
                {ins.map((it,i) => (
                  <div className="insight-row card" key={i}>
                    {it.good
                      ? <TrendingUp size={15} style={{ color: 'var(--gain)', flexShrink: 0, marginTop: 1 }} />
                      : <AlertTriangle size={15} style={{ color: 'var(--warn)', flexShrink: 0, marginTop: 1 }} />}
                    <span>{it.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}

        {/* bottom padding */}
        <div style={{ height: 40 }} />
      </div>
    </>
  )
}
