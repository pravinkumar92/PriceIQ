# PriceIQ

Pricing that follows the customer's revenue, for AI products.

PriceIQ finds the customers who cost more in AI than they pay, replays your real customers under three new pricing models with Stripe's own invoice math, and switches the ones you pick. Locked guardrails block a bad switch before Stripe sees it, a crash test runs simulated customers three months ahead on test clocks, and every customer can read their next invoice line by line and question it before it is final. PriceIQ charges the same way it tells you to price: 1% of your Stripe revenue, never under $9 or over $499 a month.

![margin page](docs/img/margin.png)

![pricing page](docs/img/pricing.png)

![replay page](docs/img/replay.png)

![switch page](docs/img/switch.png)

**Works with**

Billing: ![Stripe](https://img.shields.io/badge/Stripe-635BFF?logo=stripe&logoColor=white)<br>
AI providers: ![OpenAI](https://img.shields.io/badge/OpenAI-000000) ![Anthropic](https://img.shields.io/badge/Anthropic-191919?logo=anthropic&logoColor=white) ![OpenRouter](https://img.shields.io/badge/OpenRouter-94A3B8) ![LiteLLM](https://img.shields.io/badge/LiteLLM-0117BE)<br>
LLM: ![Groq](https://img.shields.io/badge/Groq-F55036) ![OpenAI](https://img.shields.io/badge/OpenAI-000000)<br>
Finance context: ![Slack](https://img.shields.io/badge/Slack-4A154B)

## Try it

With Docker:

```
cp .env.example .env                     # add a Stripe sandbox secret key and a Groq or OpenAI key
docker compose up --build                # http://localhost:8080
docker compose run --rm priceiq seed    # optional: a fictional AI coding assistant, 60 customers, 90 days
```

No keys in a file? Leave `STRIPE_SECRET_KEY` empty and paste your keys in the app with **Connect Stripe**.

Without Docker: run `pnpm install && pnpm build` in `web/`, then `cargo run --release -- serve` in `server/`. For development, `pnpm dev` serves the UI on :5180 with the server on :8080.

## How it works

1. **Connections** imports your products, prices, meters, customers and invoices from Stripe.
2. **Margin** lines up what each customer paid with the AI cost they created, by feature and by plan, and flags losses every week.
3. **Pricing** drafts seat plus overage, unified credits and pay per output from your unit costs, at the target margin on AI usage you pick (50 to 80% on the page, 67% by default, so usage is priced at about 3x what it costs you). An LLM then tunes and explains them inside rails that keep that margin.
4. **Replay** asks Stripe to price every customer, month and model with an invoice preview.
5. **Guardrails** are rules the server checks before it writes anything to Stripe: the first new bill is at most 50% above the last one, no bill goes above $2,000 a month, the new price starts at the first renewal at least 30 days away, and no customer with an open dispute or an unpaid invoice is moved. A blocked customer is skipped and the block is logged with its rule.
6. **Switch** creates the prices in Stripe, moves customers at renewal with subscription schedules, caps the first new bill with a credit grant, and shows that first bill on a test clock.
7. **Crash test** runs six simulated customers three months ahead on two Stripe test clocks (trial, mid-month upgrade, list price change, scheduled change, coupon, cancel) and checks every invoice against what the plan says. A bill that differs is flagged with the amount it should have been.
8. **Invoices** shows each customer's next invoice from Stripe's invoice preview, with a plain note under every line written by the LLM. A link gives the customer the same page with no app around it. They ask about a line; you answer with a credit (a negative invoice item on the subscription) before Stripe makes the invoice final, and both pages show the new total at once.
9. **Customer emails** drafts one price change email per customer you move, from their own bills. PriceIQ never sends them: download each as an .eml draft or all of them as a CSV.
10. **AI CFO Copilot** answers financial questions about your margin, customers and AI costs. Every answer is grounded in your real Stripe data - the LLM never invents numbers. Includes a business health score, priority actions and a profit recovery panel.

**Playground** puts any business in three SQL tables (customers, bills, usage) in your browser. Pick a business, change it with SQL, upload your own CSV, or press **Copy for agent** to have any AI agent write one. Each change runs the same margin check and pricing drafts, without touching Stripe.

**Weekly alert** posts the weekly margin check to a Slack channel: the headline, gross margin, who loses money and the leak a month, with a link back.

**Local prices** shows what a customer abroad pays for each price of the recommended model, in 12 currencies.

**AI Chat** - Claude, ChatGPT and other MCP clients can ask PriceIQ about your margin. The MCP server at `/mcp` speaks streamable HTTP and has five read-only tools: `margin_summary`, `losing_customers`, `replay_results`, `pricing_models` and `data_sources_coverage`.

## Stripe and APIs used

| Stripe | Used for |
|---|---|
| `POST /v1/invoices/create_preview` | The replay: Stripe prices past months under each model |
| Billing Meters, `meter_events`, `event_summaries` | Usage per customer per month, and new meters for credits |
| Products, prices (licensed, graduated tiers, metered) | The new pricing, plus licensed twins for previews |
| Subscriptions, `subscription_schedules` | Move customers at renewal, with no mid-month change |
| `billing/credit_grants`, `credit_balance_summary` | The first-bill guardrail, and PriceIQ's own credits |
| `test_helpers/test_clocks` | The seed's 90 days of history, the first bill after a switch, and the crash test |
| Coupons | Kept through previews and schedules |
| `checkout/sessions` (subscription mode) | PriceIQ's own bill: start the subscription with a card |
| `invoiceitems` (negative) | A credit on a customer's next invoice, after they question a line |
| FX Quotes API | Accurate local currency pricing suggestions |

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Rust + Axum |
| Frontend | React + Vite + TypeScript |
| Database | SQLite (local, per workspace) |
| AI / LLM | Groq (Llama) or any OpenAI-compatible API |
| Billing | Stripe (sandbox / test mode only) |
| Deployment | Docker + Docker Compose |

## Whats where

| folder | what |
|---|---|
| `server/` | Rust (Axum). API, Stripe client, replay engine, seed, guardrails, AI CFO |
| `web/` | React + Vite + TypeScript. The UI |
| `docs/` | Writeup and demo screenshots |

## .env keys

```
STRIPE_SECRET_KEY=sk_test_...     # Stripe sandbox secret key
LLM_API_KEY=gsk_...               # Groq key (console.groq.com) - free tier available
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=openai/gpt-oss-20b
PRICEIQ_SCOPE=app=pipwick         # scope to the demo business
PUBLIC_URL=http://localhost:8080
```

Get a free Groq key at [console.groq.com](https://console.groq.com).

## Security

- Live Stripe keys (`sk_live_`, `rk_live_`) are refused at startup - sandbox only
- Visitor keys live only in server memory, never on disk, dropped after 6 hours idle
- LLM never receives customer PII - only aggregated financial figures
- All billing changes require explicit owner approval - nothing writes to Stripe automatically
- `.env` is in `.gitignore` - keys are never committed

## Pricing

Free to find the leak. Then 1% of your Stripe revenue, $9 to $499 a month. A meter and a tiered price in Stripe do the math, so Stripe itself enforces the floor and the cap.

---

Built for **Make it Count, Delhi, 12 Dec 2026**.
