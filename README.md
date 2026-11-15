# Spark for business partners

<div class="pub-note">
  <b>Published overview.</b> This is the partner-facing subset of the Spark documentation at
  <a href="https://dong-xiao.github.io/spark-overview/">dong-xiao.github.io/spark-overview</a>.
  The product spec, contracts and implementation remain private. For the slides, open the
  <a href="viewer.html">visual viewer</a>.
</div>


Seven one-page visuals explaining what Spark is, how an order flows through it,
where it plugs into the outside world, what the customer actually sees on
WhatsApp, and which backend calls sit behind each screen.

These describe the **approved v1 design** (BL-001 revision 3.2). Implementation is
in progress; the visuals are not a claim that every component is live. The
sequence diagrams are target design, not runtime evidence.

| # | Visual | What it answers |
|---|---|---|
| 1 | <img src="out/thumbs/01-ecosystem.jpg" width="420" alt="Spark ecosystem"> | Who the customers and stakeholders are, and what sits around Spark |
| 2 | <img src="out/thumbs/02-order-journey.jpg" width="420" alt="Order journey"> | What happens between “hello” on WhatsApp and a delivered, reconciled order |
| 3 | <img src="out/thumbs/03-integrations.jpg" width="420" alt="Integrations"> | Which external services Spark depends on, and how failures are contained |
| 4 | <img src="out/thumbs/04-whatsapp-screens-a.jpg" width="420" alt="WhatsApp screens 1–4"> | Simulated WhatsApp UI: catalog, product, quote, payment |
| 5 | <img src="out/thumbs/05-whatsapp-screens-b.jpg" width="420" alt="WhatsApp screens 5–8"> | Simulated WhatsApp UI: receipt, shipping, Q&A, human handoff |
| 6 | <img src="out/thumbs/06-sequence-a.jpg" width="420" alt="Sequence: catalog to confirmed order"> | How catalog, product, quote and confirmation call backend tools |
| 7 | <img src="out/thumbs/07-sequence-b.jpg" width="420" alt="Sequence: payment to handoff"> | How M-Pesa and courier webhooks close the loop, and when the AI stops |

The full deck is [`out/spark-business-overview.pdf`](out/spark-business-overview.pdf)
(7 pages).

---

## 1. The one-paragraph version

Spark is the operating brain behind a WhatsApp-first retailer. A customer sees a
normal WhatsApp conversation; behind it, Spark turns the message into a scoped
contact, a live quote, a stock reservation, an order, a payment request, a
delivery task and a reconciled ledger. Staff stop being the message bus. They
keep the decisions that need a human — money exceptions, wholesale terms,
complaints, refunds and legal threats — with the context already assembled.

WhatsApp, Instagram and Facebook are **storefronts**, not the product. The same
product can later serve Messenger, Instagram DM, TikTok DM, web or SMS by adding
an adapter, not by rebuilding the core.

---

## 2. Customers

| Customer | What they want | How they meet Spark | What “good” looks like |
|---|---|---|---|
| **Retail shopper** | The right product, a clear price, delivery, a receipt | WhatsApp, usually arriving from a Facebook/Instagram ad | Answered in their language, quoted from live stock, paid safely, told what happens next |
| **Wholesale buyer** | MOQ, terms, availability, a repeatable supply relationship | WhatsApp, then a human | Fast qualification and quote; every term and credit decision stays with sales |
| **Internal staff** (sales, support, warehouse, finance, ops) | Fewer repetitive messages, a clean queue of real exceptions | Admin portal and PWA | They see only work that needs them, with facts, history and a proposed next step |

Non-customers are explicit: Spark is not a generic CRM replacement, not a
marketplace, and not a channel-specific chatbot.

---

## 3. Stakeholders and what stays human

| Stakeholder | What Spark gives them | What remains theirs |
|---|---|---|
| **Owner / CEO** | Sales, margin, cash, stock, pipeline and agent performance in one view | Pricing strategy, growth bets, final scale decision |
| **Sales** | Qualified leads, pipeline, wholesale context, prepared quotes | Wholesale terms, credit, discounts above the cap, relationship |
| **Support** | Tickets with conversation history, SLA clock and suggested resolution | Complaints, goodwill, anything reputational |
| **Warehouse** | Accurate stock, reservations, pick/pack/dispatch queue | Physical counts and corrections, dispatch sign-off |
| **Finance** | One payment view, matched receipts, exception queue | Payment exceptions, refunds, credit, reconciliation sign-off |
| **Ops lead** | Stuck-journey queue, integration health, on-call rota | Triage, escalation, daily operating rhythm |
| **Developer / integrator** | Typed ports, contracts, logs, replay and DLQ tools | Adapter choices, provider onboarding, incident response |

The 80/20 mission is about **digital business steps**, not silencing
conversations. A staff edit or approval counts as a human touch even when no
message is sent.

Mandatory human handoff: refunds, complaints, payment disputes,
wholesale/credit, legal threats, and any explicit customer request. Coverage is
24/7 with a tiered on-call SLA: under 15 minutes between 08:00 and 18:00 EAT,
under 30 minutes otherwise; P1 pages the on-call owner.

---

## 4. Integration points

| Integration | Why it exists | If it is unavailable |
|---|---|---|
| **WhatsApp Cloud API / BSP** | Inbound and outbound messages, templates, media, ad referrals | Queue inbound events; safe fallback; alert; no invented replies |
| **LLM gateway (LiteLLM)** | Intent, language, tool planning, summaries — one route to pinned models | Degrade to deterministic flows and human handoff |
| **M-Pesa Lipa Namba + Paybill** | Payment request, status and verified receipt; both formats built from day one | No order is marked paid; customer is told payment is unavailable |
| **Email** | Order confirmations, invoices, receipts | Retry, then surface as an exception; WhatsApp remains the primary notice |
| **Courier / shipping** | Delivery quote, dispatch, tracking | Manual quote/dispatch fallback; zone marked unknown, not guessed |
| **Object storage** | Product images, chat media, exports, backups | Retry; block media-dependent steps rather than losing the artifact |
| **Meta ads / FB / IG referral** | Campaign attribution | Journey continues; attribution marked unknown |
| **Observability** | Errors, traces, metrics, alerts | Local logs and alerting continue; incident is still visible |

Every external call has a timeout, an idempotency key, bounded retry with jitter,
a circuit breaker, a dead-letter queue and a per-provider health view. No vendor
SDK type reaches the domain; swapping a provider is an adapter plus configuration.

**Data and money boundaries.** Local Postgres is authoritative for catalog,
price and stock; Commerce Manager is a one-way projection. Production data and
backups live in South Africa (`af-south-1`) with a PDPA cross-border assessment
recorded. A payment is real only when an exact gateway receipt matches amount,
currency, account and order — never a screenshot or a model claim.

---

## 5. What the customer sees

The customer installs nothing and never sees a Spark-branded page. The storefront
is their own WhatsApp thread; WhatsApp renders native product cards, lists,
buttons and documents from payloads Spark composes. Spark supplies the
conversation design, copy and state; it cannot draw custom screens inside
WhatsApp.

Screens 4 and 5 simulate one continuous thread with representative data. Screens
6 and 7 show the calls behind those screens. **All names, phone numbers,
references and amounts below are fictional.**

### Simulated data

| Item | Value |
|---|---|
| Business | Kariakoo Home & Phone, Dar es Salaam |
| Customer | Neema Joseph, Kariakoo |
| Basket | 2 × Sunlight 5L @ TZS 18,500 · 1 × Ariel 1kg @ TZS 6,500 · 1 × Anker 20W @ TZS 25,000 |
| Delivery quote | Kariakoo · TZS 3,000 · tomorrow 10:00–14:00 |
| Quote | Q-8821 version 7 · TZS 71,500 · stock held 30 minutes |
| Order | SPK-1042 · `pending_payment` → `paid` |
| Payment | Lipa Namba `5012345` or Paybill `400200` · account `SPK-1042` · M-Pesa ref `QGJ7X2K9LM` |
| Courier | Piki Dar · `TRK-88214` · delivered 11:25 |
| Exception | Ticket `T-4412` · Anker charger refund TZS 25,000 · staff Asha |
| Policy | Returns policy v3 · 7 days unopened · manufacturer warranty on opened items |
| CSAT | Prompted after delivery; no score is claimed in the simulation |

### Screen → backend call mapping

| Screen | Customer action / inbound event | Backend calls, in order | State after |
|---|---|---|---|
| **1 · Catalog** | Taps “Browse products” (button reply) | Signed webhook → adapter `verify_inbound`, dedupe, normalize → `search_products`, `get_product`, `check_stock`; reply `product_list` + `text_fallback` | Contact and conversation touched; no business write |
| **2 · Product & delivery** | “Nahitaji 2 × Sunlight 5L. Delivery to Kariakoo.” | `get_product` → `check_stock` → `get_delivery_quote`; reply product card + quick replies | Quote inputs known; no business write |
| **3 · Quote & consent** | Adds Ariel and Anker, then taps “Confirm order · v7” | `create_order_draft` → `reserve_stock`; reply quote v7; on button: verify button ID + quote version → `confirm_order(quote v7)` | Quote Q-8821 v7, 30-minute hold, order SPK-1042 `pending_payment` |
| **4 · Payment** | Taps “Check payment status” (repeatable) | `create_payment_link` → reply Lipa Namba + Paybill; on status tap: `get_payment_status` | Instructions sent; chat never creates a paid state |
| **5 · Receipt** | Pays in the M-Pesa app or USSD, outside WhatsApp | `POST /webhooks/mpesa` → verify signature, dedupe, persist receipt → `match_receipt(receipt_id)`† → `send_receipt`† | Paid only on exact amount/account/order match; stock committed; receipt PDF |
| **6 · Shipping & CSAT** | “Where is my order?”; taps a CSAT button | `create_fulfillment_task`† → `POST /webhooks/carrier` → `record_carrier_status`† → `send_tracking_notice`† | `out_for_delivery` → `delivered`; CSAT stored |
| **7 · Q&A** | “Return policy for a charger?”; “Do you deliver to Mikocheni?” | `get_order_status` → `get_business_policy`; `get_delivery_quote` | Read-only; answer cites returns policy v3 |
| **8 · Handoff** | Taps “Talk to a person”; staff replies | `handoff` → `create_ticket`; staff action recorded in the portal | AI paused; ticket T-4412; refund recorded by staff |

† System-principal handler call. The model cannot invoke it; the integration
handler runs it after signature verification and dedupe. `verify_inbound` is an
adapter function, not an agent tool.

Two on-demand reads are not drawn as separate sequence steps: screen 4’s
`get_payment_status` poll and screen 7’s Mikocheni `get_delivery_quote`. They reuse
the same scoped-read path as the drawn calls.

---

## 6. Reading the sequence diagrams

Each sequence slide numbers its own calls. Slide 6 covers catalog, quote and
consent (steps 1–22); slide 7 covers payment, fulfilment and handoff (steps 1–19,
plus two amber external-event bands). The call order matches the screen mapping
above.

- **Solid arrow** — a call or an outbound send.
- **Dashed arrow** — a return value or read result.
- **Amber band** — an external event Spark does not control: the customer paying
  outside WhatsApp, an M-Pesa callback, a courier callback.
- **Numbered circle** — a step referenced in the mapping table.

Two deliberate compressions:

1. Outbound arrows labelled **“via adapter”** stand for agent → channel adapter →
   Cloud API. The adapter owns signature verification, idempotency keys, bounded
   retries and the dead-letter queue.
2. **System-principal** calls (`match_receipt`, `send_receipt`,
   `record_carrier_status`, `create_fulfillment_task`, `send_tracking_notice`)
   run in handlers, not in the LLM. The AI proposes; the handler and the rules
   dispose.

Tool names match `contracts/agent-tool-registry.v1.json`. The diagrams do not
claim that a BSP, M-Pesa or courier API has been verified in production; those
remain pilot gates.

---

## 7. The pilot in six gates

| Gate | What must be true |
|---|---|
| **Spec approval** | Approved 2026-11-15 (revision 3.2) |
| **Production data** | Data map, retention/export/delete controls, vendor arrangements; synthetic data until then |
| **Non-payment pilot entry** | 5-day operational drill including a weekend night and a P1 page; staffed rota; rollback; channel proof |
| **Paid-flow activation** | At least one approved M-Pesa account and a verified live gateway; separate evidence from sandbox |
| **Pilot exit** | ≥100 mature eligible journeys, ≥50% containment, zero critical errors, 100% mandatory handoff, SLA met, cost reported |
| **Scale review** | 8 weeks of production evidence; decide expand, hold or narrow — never an automatic authority increase |

The pilot starts on catalog, conversation, order-draft and non-payment
journeys. Until a payment account is approved, Spark explains that payment is
unavailable; no order becomes paid and no stock is committed on a promise.

---

## 8. Editing and re-rendering

Sources are plain HTML/CSS/JS in [`src/`](src). Each slide is a fixed 1600×1000
canvas, so it prints cleanly to a 16:10 slide or exports at 2× for chat and decks.

```bash
# from this directory

# render all seven PNGs (macOS Chrome)
for f in 01-ecosystem 02-order-journey 03-integrations \
         04-whatsapp-screens-a 05-whatsapp-screens-b \
         06-sequence-a 07-sequence-b; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=2 --window-size=1600,1000 \
    --screenshot="out/$f.png" "file://$PWD/src/$f.html"
done
```

The sequence slides use [`src/sequence.js`](src/sequence.js), a small declarative
SVG renderer. Edit the actor list and group rows at the bottom of the two HTML
files; the renderer lays out lanes, bands, badges and labels.

Build the 7-page PDF with Pillow (`python3 -m pip install pillow` if needed):

```bash
python3 - <<'PY'
from PIL import Image

names = [
    "01-ecosystem", "02-order-journey", "03-integrations",
    "04-whatsapp-screens-a", "05-whatsapp-screens-b",
    "06-sequence-a", "07-sequence-b",
]
pages = [Image.open(f"out/{n}.png").convert("RGB") for n in names]
pages[0].save(
    "out/spark-business-overview.pdf",
    save_all=True,
    append_images=pages[1:],
    resolution=240,
)
PY
```

Content follows the PRD, operating contract and system map. If those change,
re-render and update the captions here.
