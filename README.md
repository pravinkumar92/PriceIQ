# PriceIQ

**AI Revenue Intelligence & Pricing Optimization for AI Products.**

> Understand every customer's true cost. Optimize every pricing decision. Protect every dollar of profit.

PriceIQ connects to your Stripe sandbox, reads your customers, subscriptions, invoices and AI usage, then tells you who costs more than they pay, proposes smarter pricing, replays your real customers under each new model using Stripe's own invoice math, and switches the ones you pick — safely.

![PriceIQ margin page](docs/img/margin.png)

---

## What PriceIQ Does

Most AI SaaS companies bill a flat monthly fee. Some customers use almost no AI. Others run agents all day and cost you far more than they pay. The Stripe dashboard does not show this gap.

PriceIQ finds it, fixes it, and protects you from doing it wrong.

**The core loop:**

1. **Margin** — Who costs more than they pay? PriceIQ lines up 90 days of Stripe invoices and meter usage against the AI cost of every customer.
2. **Pricing** — AI drafts three new pricing models (seat + overage, unified credits, pay per output) sized from your real unit costs, tuned by an LLM.
3. **Replay** — Stripe prices every past month under each new model using invoice previews. Every number comes from Stripe, not from estimates.
4. **Switch** — Five locked guardrails check every customer before anything is written to Stripe. The new price starts at their first renewal, never mid-month.
5. **AI CFO Copilot** — Ask questions about your margin, customers and AI costs. Answers are grounded in your real Stripe data — the LLM never invents numbers.

---

## Features

### Margin Intelligence
- Per-customer revenue vs AI cost breakdown
- Gross margin per customer, per plan, per AI feature
- Loss-making customer detection and weekly alerts
- 90-day trending across three billing windows
- Slack weekly alert with headline and leak estimate

### AI Pricing Proposals
- Three model drafts: seat + overage, unified credits, pay per output
- Sized from your real meter usage and unit costs
- LLM-tuned inside rails that protect your target margin
- Explained against your own pricing page and competitors

### Revenue Replay
- Stripe `create_preview` API for every customer × month × model
- Real Stripe invoice math — discounts, taxes, meters all applied
- FX-aware for customers billed in non-USD currencies
- Side-by-side margin comparison across all models

### Pricing Guardrails & Safe Switch
Five rules the server checks before writing anything to Stripe:
| Rule | Detail |
|---|---|
| Max 50% first-bill increase | Ramp credit issued to cap the first month |
| $2,000/month cap | No customer is ever moved above this |
| 30 days notice | Switch starts at the first renewal 30+ days away |
| Open dispute | Customer with an active dispute is never moved |
| Unpaid invoice | Customer with an open invoice is never moved |

### AI CFO Copilot
- In-app financial assistant grounded in real Stripe data
- Answers questions about margin, customers, AI costs and pricing
- Business health score (0–100) across margin, customers, payments and trend
- Priority action queue — what to fix first
- Profit recovery panel — underpriced accounts, failed payments, revenue concentration risk
- Powered by Groq (Llama) — fast, free, OpenAI-compatible

### Customer Invoices
- Next invoice preview for every active subscriber
- LLM explains each line in plain words
- Shareable customer link — the customer sees only their own invoice
- Customers can ask about a line before it is finalised
- One-click credit to adjust the invoice before Stripe charges it

### Crash Test
- Six simulated customers run three months ahead on Stripe test clocks
- Checks every invoice against what the plan says
- Flags any bill that differs from expected with the exact amount

### Additional Tools
- **Finance Notes** — Slack-sourced deal notes, price locks and custom deals
- **Experiments (Playground)** — Pricing formula editor in SQL, no Stripe required
- **Local Prices** — What a customer abroad pays in 12 currencies (Stripe Adaptive Pricing + PPP suggestion)
- **AI Chat (MCP)** — Read-only MCP server for Claude, ChatGPT and Cursor

---

## Stripe APIs Used

| API | Used for |
|---|---|
| `POST /v1/invoices/create_preview` | Replay — Stripe prices past months under each new model |
| Billing Meters + `meter_events` + `event_summaries` | Usage per customer per month |
| Products, Prices (licensed, graduated, metered) | New pricing models |
| Subscriptions, `subscription_schedules` | Move customers at renewal, no mid-month change |
| `billing/credit_grants` | First-bill ramp cap |
| `test_helpers/test_clocks` | Seed data, crash test, first-bill preview |
| `invoiceitems` (negative) | Customer credit after a questioned line |
| `checkout/sessions` | PriceIQ's own billing |
| Coupons | Preserved through previews and schedules |
| FX Quotes API | Accurate local currency pricing |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Rust + Axum |
| Frontend | React + Vite + TypeScript |
| Database | SQLite (local, per workspace) |
| AI | Groq (Llama 3) / OpenAI-compatible |
| Billing | Stripe (sandbox/test mode) |
| Deployment | Docker + Docker Compose |

---

## Run It

### With Docker (recommended)

```bash
cp .env.example .env
# Add your Stripe sandbox key and LLM key to .env
docker compose up --build
# App at http://localhost:8080
```

Seed the fictional demo business (pipwick — an AI coding assistant, 60 customers, 90 days):

```bash
docker compose run --rm priceiq seed
```

### .env Keys

```env
STRIPE_SECRET_KEY=sk_test_...     # Stripe sandbox secret key
LLM_API_KEY=gsk_...               # Groq key (console.groq.com) or OpenAI key
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=llama-3.3-70b-versatile
PRICEIQ_SCOPE=app=pipwick          # scope to the demo business
PUBLIC_URL=http://localhost:8080
```

Get a free Groq key at [console.groq.com](https://console.groq.com) — 60 requests/minute free.

### Without Docker

```bash
# Frontend
cd web && pnpm install && pnpm dev   # http://localhost:5180

# Backend
cd server && cargo run -- serve      # http://localhost:8080
```

---

## Demo Flow

After seeding, follow the six steps in the app:

1. **Connections** — Stripe is connected, meters and products imported
2. **Margin** — Check margin → see which customers are losing you money
3. **Pricing** → Suggest pricing models → AI drafts three options
4. **Replay** → Replay the last 90 days → see real Stripe math on each model
5. **Switch** → Select loss-making customers → guardrails check automatically → approve
6. **AI CFO** → Ask "Which customers are losing me money?" → grounded answer from Stripe data

---

## Security

- Live Stripe keys (`sk_live_`, `rk_live_`) are refused at startup — sandbox only
- Visitor keys live only in server memory, never on disk, dropped after 6 hours idle
- LLM never receives customer PII — only aggregated financial figures
- All billing changes require explicit approval — nothing writes to Stripe automatically
- `.env` is in `.gitignore` — keys never committed

---

## Project Structure

```
priceIQ/
├── server/          # Rust + Axum backend
│   └── src/
│       ├── api.rs       # All HTTP routes
│       ├── margin.rs    # Customer profitability analysis
│       ├── pricing.rs   # AI pricing proposal generation
│       ├── replay.rs    # Stripe invoice preview engine
│       ├── switch.rs    # Safe subscription migration
│       ├── guard.rs     # Five pricing guardrails
│       ├── seed.rs      # Demo data generator
│       └── ...
├── web/             # React + Vite frontend
│   └── src/
│       ├── pages/
│       │   ├── Margin.tsx      # Revenue vs AI cost dashboard
│       │   ├── Models.tsx      # AI pricing proposals
│       │   ├── Replay.tsx      # Historical replay results
│       │   ├── Switch.tsx      # Safe customer migration
│       │   ├── Cfo.tsx         # AI CFO Copilot
│       │   ├── Invoices.tsx    # Customer invoice previews
│       │   └── ...
│       ├── styles.css      # Base design tokens
│       ├── premium.css     # Enterprise design system
│       └── ...
├── Dockerfile
├── compose.yaml
└── .env.example
```

---

Built for **Make it Count, Delhi, 12 Dec 2026**.

Pricing: free to find the leak, then 1% of your Stripe revenue, $9 to $499 a month.
