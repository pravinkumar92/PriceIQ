<div align="center">

# PriceIQ

**Pricing that follows the customer's revenue, for AI products.**

[![CI](https://github.com/pravinkumar92/PriceIQ/actions/workflows/ci.yml/badge.svg)](https://github.com/pravinkumar92/PriceIQ/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-PriceIQ%20License-blue)](LICENSE)
[![Built with Rust](https://img.shields.io/badge/built%20with-Rust-orange?logo=rust)](https://www.rust-lang.org/)
[![React](https://img.shields.io/badge/UI-React%2019-61DAFB?logo=react&logoColor=black)](https://react.dev/)

PriceIQ finds the customers who cost more in AI than they pay, replays your real customers under three new pricing models using Stripe's own invoice math, and switches the ones you pick. Locked guardrails block a bad switch before Stripe sees it, a crash test runs simulated customers three months ahead on test clocks, and every customer can read their next invoice line by line and question it before it is final.

> PriceIQ charges the same way it tells you to price: **1% of your Stripe revenue, never under $9 or over $499 a month.**

**[Live Demo](https://PriceIQ.kelashik.workers.dev)**

</div>

---

![margin page](docs/img/margin.png)

---

## Works with

| Category | Integrations |
|---|---|
| Billing | ![Stripe](https://img.shields.io/badge/Stripe-635BFF?logo=stripe&logoColor=white) ![Metronome](https://img.shields.io/badge/Metronome-111111) |
| AI Providers | ![OpenAI](https://img.shields.io/badge/OpenAI-000000) ![Anthropic](https://img.shields.io/badge/Anthropic-191919?logo=anthropic&logoColor=white) ![OpenRouter](https://img.shields.io/badge/OpenRouter-94A3B8?logo=openrouter&logoColor=white) ![Vercel AI Gateway](https://img.shields.io/badge/Vercel_AI_Gateway-000000?logo=vercel&logoColor=white) ![LiteLLM](https://img.shields.io/badge/LiteLLM-0117BE) |
| Coding Agents | ![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?logo=claude&logoColor=white) ![Codex](https://img.shields.io/badge/Codex-000000) |
| Finance Context | ![Slack](https://img.shields.io/badge/Slack-4A154B?logo=slack&logoColor=white) |

---

## Quickstart

**With Docker (recommended):**

```bash
cp .env.example .env                      # add Stripe sandbox key + Groq/OpenAI key
docker compose up --build                 # starts on http://localhost:8080
docker compose run --rm priceiq seed      # optional: 45 fictional customers, 90 days of data
```

**With npx:**

```bash
npx github:wicolian/PriceIQ               # downloads server for your OS, opens http://localhost:8080
npx github:wicolian/PriceIQ seed          # seed the demo business
```

**Without Docker:**

```bash
# Terminal 1
cd web && pnpm install && pnpm build

# Terminal 2
cd server && cargo run --release -- serve
```

> No keys in a file? Leave `STRIPE_SECRET_KEY` empty and paste keys in the app via **Connect Stripe**. Each browser gets its own workspace. Live keys are refused — sandbox only.

---

## How it works

| Step | What happens |
|---|---|
| **1. Connections** | Imports products, prices, meters, customers and invoices from Stripe |
| **2. Margin** | Lines up what each customer paid vs. the AI cost they created, by feature and plan — flags losses weekly |
| **3. Pricing** | Drafts three models (seat + overage, unified credits, pay per output) at your target margin. An LLM tunes and explains them inside rails that protect that margin |
| **4. Replay** | Asks Stripe to reprice every customer, every month, under each model using invoice previews |
| **5. Guardrails** | Checks every switch: max 50% bill increase, $2,000 cap, 30-day notice, no customers with disputes or unpaid invoices |
| **6. Switch** | Creates prices in Stripe, moves customers at renewal via subscription schedules, caps the first bill with a credit grant |
| **7. Crash test** | Runs 6 simulated customers 3 months ahead on Stripe test clocks. Flags any invoice that differs from the plan |
| **8. Invoices** | Shows each customer's next invoice from Stripe preview with LLM-written plain notes per line. Customers can question a line; you answer with a credit |
| **9. Customer emails** | Drafts one price-change email per moved customer from their own bills. PriceIQ never sends — download as `.eml` or CSV |

**More tools:**

- **Playground** — any business in three SQL tables in your browser, no Stripe needed
- **Weekly alert** — posts margin check to Slack: headline, gross margin, losing customers, monthly leak
- **Local prices** — what customers abroad pay in 12 currencies, with Stripe Adaptive Pricing vs. PPP-adjusted suggestions
- **MCP server** — Claude, ChatGPT and other MCP clients can query your margin at `/mcp`
- **Under the hood** — every Stripe, Metronome and LLM call live, with the reason

---

## Screens

| Margin | Pricing | Replay |
|---|---|---|
| ![margin](docs/img/margin.png) | ![pricing](docs/img/pricing.png) | ![replay](docs/img/replay.png) |

> On the demo business (pipwick, a fictional AI coding assistant), Stripe ran 405 invoice previews. Unified credits takes it from 47.5% to 79.0% gross margin and from 7 customers losing money to none.

---

## Stripe & Metronome APIs

<details>
<summary><strong>Stripe APIs used</strong></summary>

| API | Used for |
|---|---|
| `POST /v1/invoices/create_preview` | The replay: Stripe prices past months under each model |
| Billing Meters, `meter_events`, `event_summaries` | Usage per customer per month, and new meters for credits |
| Products, prices (licensed, graduated tiers, metered) | The new pricing, plus licensed twins for previews |
| Subscriptions, `subscription_schedules` | Move customers at renewal, with no mid-month change |
| `billing/credit_grants`, `credit_balance_summary` | First-bill guardrail and PriceIQ's own credits |
| `test_helpers/test_clocks` | 90-day seed history, first bill after switch, crash test |
| `oauth/token` (Stripe Apps) | Continue with Stripe: read-only sign-in, write only for a switch |
| `checkout/sessions`, `billing_portal/sessions` | PriceIQ's own subscription and customer portal |
| `invoiceitems` (negative) | Credit on a customer's next invoice |
| `fx_quotes` (preview) | Live rates for local currency pricing |
| Webhooks | `checkout.session.completed`, `invoice.paid`, `customer.subscription.*` |

</details>

<details>
<summary><strong>Metronome APIs used</strong></summary>

| API | Used for |
|---|---|
| `billable-metrics`, `customers`, `ingest` | Token-level AI cost ledger by model and feature |
| `usage/groups` | Cost by model on the margin page |
| `contract-pricing/products`, `rate-cards` | Rate card for contract deals |
| `contracts/create` | Enterprise contract terms |

</details>

Stripe API version `2026-10-28.endive`, called over plain HTTP from Rust.

---

## Environment variables

```bash
STRIPE_SECRET_KEY=sk_test_...        # Stripe sandbox secret key (required)
LLM_API_KEY=gsk_...                  # Groq key — free tier at console.groq.com
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=openai/gpt-oss-20b
PUBLIC_URL=http://localhost:8080
```

---

## Pricing

| Plan | Price | Includes |
|---|---|---|
| **Free** | $0 | Unlimited margin checks and replays. No account needed for sandbox/test keys |
| **Revenue share** | 1% of Stripe revenue | $9 min, $499 max per month. Guardrails, switch, invoices. Crash tests $1/run |
| **Enterprise** | from $499/mo or $4,990/yr | Slack finance context, multiple Stripe accounts, Metronome contracts, priority support |

The fee is a Stripe Billing Meter + graduated tiered price — the floor and cap are Stripe rules, not PriceIQ code.

---

## Security

- Live Stripe keys (`sk_live_`, `rk_live_`) refused at startup
- Visitor keys live in server memory only, never on disk, dropped after 6 hours idle
- LLM never receives customer PII — only aggregated financial figures
- All billing changes require explicit owner approval
- `.env` is in `.gitignore` — keys are never committed
- Tokens encrypted with ChaCha20-Poly1305, stored server-side only

---

## Stack

| Layer | Technology |
|---|---|
| Backend | Rust + Axum + Tokio + rusqlite |
| Frontend | React 19 + Vite 8 + TypeScript 7 |
| Database | SQLite (local, per workspace) |
| AI / LLM | Groq (Llama) or any OpenAI-compatible API |
| Billing | Stripe (sandbox / test mode only) |
| Deployment | Docker + Cloudflare Containers |

One binary serves both the API and the UI.

---

## Repo layout

```
server/   Rust — API, Stripe client, replay engine, seed, guardrails
web/      React + Vite + TypeScript — UI
deploy/   Cloudflare Worker + container config
docs/     Writeup and screenshots
```

---

## Licence

From v0.3.0, PriceIQ is source-available under the [PriceIQ License](LICENSE) — free for sandboxes, evaluation (30 days), companies under $100k revenue, and personal use. Production use on live Stripe data requires a paid licence.

v0.2.0 and all commits before the licence change remain under the [MIT License](LICENSE-MIT).

```bash
priceiq licence acct_123    # check which accounts and plan a licence covers
```

---

<div align="center">

Built for **Make it Count, Delhi — 12 Dec 2026**

</div>
