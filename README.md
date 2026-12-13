# FreshFlow — Supermarket Deli Production & Markdown AI Prototype

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-059669?style=for-the-badge&logo=vercel)](https://freshflow-liard.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-149eca?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-06b6d4?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)

**FreshFlow** is an interactive operational prototype designed for **Supermarket Yamabuki** (*スーパーやまぶき*, an 85-store regional supermarket chain) to cut deli food waste, protect gross margin, and turn veteran floor intuition into scalable store intelligence.

🔗 **Live Demo:** **[https://freshflow-liard.vercel.app](https://freshflow-liard.vercel.app)**

---

## Project Overview & Background

During **NextGen Hackacase 2026**, this repository was built as my **personal Day 2 working prototype** to validate the core product mechanics, part-time-friendly tablet UX (designed for floor staff with an average age of 56 and a ≤30 min/day operational budget), real-time financial recalculation, and live LLM feedback loop.

- **Relationship to Team Final Version:** The team's final hackathon submission lives at **[`tetroid256/NextGenHackacase`](https://github.com/tetroid256/NextGenHackacase)**. This `freshflow` repository is the standalone personal prototype focused on full-stack interactive state sync, weather-miss recovery, cost-floor guardrails, and bilingual portfolio presentation.
- **Not a Static Mockup:** Every chief quantity override, weather forecast/actual shift, 18:30 leftover adjustment, CFO sensitivity slider, and customer QR pre-order dynamically recalculates across all three views in real time via `FreshFlowContext` (`src/context/FreshFlowContext.tsx`) persisted in browser `localStorage` (`freshflow_prototype_v1`).

> **🇯🇵 日本語サマリー (Japanese Summary)**
> - **背景と位置づけ**: **NextGen Hackacase 2026** において開発した**個人制作の Day 2 動作プロトタイプ**です。チーム開発の最終提出版は **[`tetroid256/NextGenHackacase`](https://github.com/tetroid256/NextGenHackacase)** に格納されており、本リポジトリは現場タブレットUX・天候急変リカバリー・原価下限ガード・ROI試算・日英切替をリアルタイム連動で検証した個人プロトタイプです。
> - **公開デモ**: [https://freshflow-liard.vercel.app](https://freshflow-liard.vercel.app)（APIキー未設定のローカル環境でも決定論的フォールバックにより全機能が即時動作します）
> - **設計の核**: 「前日実績」に引っ張られない**4週同曜日平均（半額売切除外）**、**18:30 急な雨の早期見切り**、**52%原価下限ガード**、**ベテラン暗黙知のAI構造化**、および **QR事前予約とのリアルタイム連動** を1つの状態管理で統合しています。

---

## Screenshots

### 1. 17:00 Next-Day Production Plan & Tacit Knowledge Capture
![FreshFlow 17:00 Next-Day Production Plan](docs/screenshots/chief-1700-plan.png)
*Chief Tablet (Plan tab): Contrasts the 4-week same-weekday full-price baseline against excluded yesterday sales, visualizes the stacked production formula, and captures 1-tap chief overrides with AI-generated rationale.*

### 2. 18:30 Live Markdown & Sudden Rain Waste Recovery
![FreshFlow 18:30 Live Markdown with Sudden Rain Recovery](docs/screenshots/chief-1830-markdown.png)
*Chief Tablet (Markdown tab): With Sudden Rain Recovery active, triggers early 20% / 30% markdown stickers, enforces the 52% cost-floor guardrail, and surfaces avoided disposal fees (`¥95/kg`).*

### 3. CFO Net-Value & 2-Stage Weather Recovery Simulator
![FreshFlow CFO and Sudden Rain Simulator](docs/screenshots/cfo-simulator.png)
*CFO Simulator tab: Displays conservative 5-store pilot and 85-store annual ROI projections alongside interactive sensitivity sliders and Recharts breakdown/scenario charts.*

---

## Key Features

### 1. 17:00 Next-Day Production Plan (`ChiefTablet` — Plan Tab)
- **Full-Price Baseline Formula (No Yesterday Bias):**
  ```text
  recommendedQty = Math.round(fourWeekSameWeekdayAvgExclHalfPrice * weatherFactor * eventFactor)
                 + oneTimePreorders + recurringPreorders + chiefManualDelta
  ```
- **Visual Stacked Breakdown Bar:** Explicitly separates **4-week same-weekday average (excluding half-price sell-outs)**, weather multiplier, AI/event adjustment, one-time & recurring QR pre-orders, and manual overrides—while visibly crossing out noisy `yesterdaySales` as excluded from calculation.
- **1-Tap Tacit Knowledge Capture:** Staff choose quick delta presets (`-5` to `+5`), pick one of 6 structured reason tags (*Local Sports Day*, *Competitor Flyer Sale*, *Payday*, *Sudden Rain*, *School Break*, *Chief Floor Intuition*), optionally add a memo, and submit to `/api/ai` to generate a 1-line rationale, structured learning tag, and next-forecast adjustment (`-15%` to `+15%`).

### 2. 18:30 Live Markdown & Waste Recovery (`ChiefTablet` — Markdown Tab)
- **Downward-Only Tiered Discounts (`0%` / `20%` / `30%` / `50%`):** Intentionally eliminates the ineffective `10%` step; unlocks the `50%` tier only in **Final 60-Min Mode**.
- **52% Cost-Floor Guardrail:** Backend formula enforces `discountedPrice >= Math.ceil(price * 0.52)` and displays clear clamped labels (`50% Tier (Cost-Floor)` / `半額帯（原価下限適用）`) alongside printable sticker previews and per-pack gross margin.
- **2-Stage Sudden Rain Recovery:** Detects divergence between the prior-day forecast (*Sunny*) and 18:30 live weather (*Sudden Rain*) to recommend early `20%` or `30%` markdowns before `¥95/kg` (`~¥38/pack`) disposal fees hit.

### 3. CFO Sudden Rain Simulator & ROI Projection (`CfoSimulator`)
- **Synchronized Weather Toggle:** Flipping *"Forecast: Sunny → 18:30: Sudden Rain"* or *Final 60-Min Mode* updates both executive ROI metrics and floor markdown recommendations in real time.
- **Conservative Financial Sliders:** Models **Waste Reduction** (default `20%`), **Markdown Reduction** (default `15%`, conservatively counted at `50%`), and **Cannibalisation / Lost-Sales Deduction** (default `25%`).
- **Executive KPIs & Recharts Visualizations:** Projects **5-Store 12-Week Pilot Net Value** (`~¥2.7M` / `271万円`), **85-Store Annual Net Value** (`~¥200M` / `19,988万円`, `+23%` of Yamabuki's `¥870M` operating profit), and **Per-Store ROI** (`¥50k/mo` cost → `5.4x` return at baseline) with an annual value bridge chart and `10%–30%` waste-reduction sensitivity chart.

### 4. Customer QR Pre-Order (`QrPreorder`)
- **Dual QR Entry Channels:** Simulates a mobile customer flow scanned from either a **Sold-Out Shelf QR** (evening empty shelf) or a **Post-Checkout Receipt QR**.
- **14:00 Cutoff, Full-Price Hold & Weekly Recurring Plan:** Customers reserve at full price (removing the incentive to wait for evening discounts) with a **weekly recurring toggle** and **1-tap weekly skip**. Issuing an order generates a pickup code (`YB-101`, etc.) and immediately increments `oneTimePreorders` or `recurringPreorders` on the Chief Tablet.

### 5. Bilingual JP / EN Toggle (`日本語 / EN`)
- Instant segmented header switch translates navigation tabs, all 10 deli SKUs, formula breakdowns, markdown badges, QR flows, Judge Notes cards, and `/api/ai` responses between Japanese and English.

### 6. Judge Notes Design Modal (`審査員向け設計解説` / `Judge Notes`)
- Accessible from the sticky header (`Esc`-dismissible), directly answering the four core hackathon judging questions:
  1. **Beyond Standard Analytics:** Half-price sell-out exclusion & 52% cost-floor guardrail.
  2. **Forecast-Miss Weather Recovery:** 2-stage 17:00 plan vs. 18:30 live sudden-rain markdown recovery.
  3. **Preventing Yesterday-Bias Errors:** Anchoring on 4-week same-weekday averages rather than yesterday's spikes/dips.
  4. **Why AI:** Structuring veteran floor memos into reusable tags and forecast adjustment factors across all 85 stores.

---

## System Architecture

```mermaid
flowchart TB
  subgraph Client["Next.js App Router Frontend (src/)"]
    Page["src/app/page.tsx (Header, JP/EN Toggle, Judge Modal)"]
    Chief["ChiefTablet (17:00 Plan & 18:30 Markdown)"]
    Cfo["CfoSimulator (Sudden Rain & ROI Charts)"]
    Qr["QrPreorder (Shelf / Receipt QR Orders)"]
    Ctx["FreshFlowContext (Shared State & Formulas)"]
    LS[("Browser localStorage (freshflow_prototype_v1)")]

    Page --> Chief
    Page --> Cfo
    Page --> Qr
    Chief <--> Ctx
    Cfo <--> Ctx
    Qr <--> Ctx
    Ctx <--> LS
  end

  subgraph Server["Next.js API Route (src/app/api/ai/route.ts)"]
    Api["POST /api/ai (Input & Key Validation)"]
    KeyCheck{"AIAND_API_KEY Present & Valid?"}
    LiveAi["ai& Chat Completions API (12s Timeout, glm-5.3-flash / gemma-4-31b-it)"]
    Parser["JSON / Text Response Parser (source: ai& Live AI)"]
    LocalFallback["Deterministic Bilingual Fallback (Keyword Classifier, source: fallback)"]

    Api --> KeyCheck
    KeyCheck -- "Yes" --> LiveAi
    KeyCheck -- "No / Dummy Key" --> LocalFallback
    LiveAi -- "200 OK + Content" --> Parser
    LiveAi -- "Error / Timeout" --> LocalFallback
  end

  Chief -- "Override Delta, Reason Tag, Memo, Weather, Locale" --> Api
  Parser -- "rationale, nextEventFactorDeltaPct, learnedTag" --> Ctx
  LocalFallback -- "rationale, nextEventFactorDeltaPct, learnedTag" --> Ctx
```

---

## Tech Stack

| Layer | Technology | Role in FreshFlow |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, Turbopack), React `19.3.1` | Full-stack UI & `/api/ai` route handler |
| **Language** | TypeScript `5` | End-to-end strict domain typing (`src/types/freshflow.ts`) |
| **Styling** | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) | Tablet-first large touch targets & responsive layout |
| **Charts & Icons** | `recharts` `3.11.3`, `lucide-react` `1.91.0` | CFO value bridge & sensitivity bar charts, UI icons |
| **AI Inference** | `ai&` OpenAI-compatible API (`https://api.aiand.com/v1/chat/completions`) | Structures chief floor memos (`zai-org/glm-5.3-flash` → `google/gemma-4-31b-it`) |
| **Offline Resilience** | Deterministic Bilingual Fallback Engine (`src/app/api/ai/route.ts`) | Instant local rationale & factor calculation when no API key is set |
| **State & Persistence** | React Context (`FreshFlowContext`) + `localStorage` | Real-time state sync across Chief, CFO, and QR views |
| **Deployment** | Vercel | Live production hosting (`https://freshflow-liard.vercel.app`) |

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js 20+** and **npm**

### 1. Clone & Install
```bash
git clone https://github.com/cheukman-yang/freshflow.git
cd freshflow
npm install
```

### 2. Configure `.env.local` (Optional)
Create `.env.local` in the project root if you want to enable live LLM inference via the `ai&` API:

```env
# Optional: enables live ai& LLM inference for Chief override learning
AIAND_API_KEY=your_aiand_api_key_here

# Optional: override primary model (defaults to zai-org/glm-5.3-flash)
# AIAND_MODEL=zai-org/glm-5.3-flash
```

> [!NOTE]
> **Works Without an API Key (APIキーなしでも動作します):**
> If `AIAND_API_KEY` is omitted, left blank, or unreachable, `POST /api/ai` automatically falls back to the built-in **Deterministic Bilingual Fallback Engine** (`Local Instant AI` / `ローカル即時AI`). All 17:00 production plans, 18:30 markdown guardrails, CFO ROI simulations, and QR pre-orders work 100% locally without external credentials.

### 3. Run Locally
```bash
# Development server (http://localhost:3000)
npm run dev

# Production build & start
npm run build
npm run start

# Lint check
npm run lint
```

---

## Project Structure

```text
freshflow/
├── docs/
│   └── screenshots/              # Portfolio screenshots embedded in README
├── src/
│   ├── app/
│   │   ├── api/ai/route.ts       # ai& LLM integration + deterministic bilingual fallback
│   │   ├── layout.tsx            # Root layout & FreshFlowProvider wrapper
│   │   └── page.tsx              # Header, view switcher, JP/EN toggle, Judge Notes modal
│   ├── components/
│   │   ├── ChiefTablet.tsx       # 17:00 Production Plan & 18:30 Markdown UI
│   │   ├── CfoSimulator.tsx      # 2-Stage Sudden Rain & CFO ROI Simulator + Recharts
│   │   └── QrPreorder.tsx        # Customer Mobile QR Pre-order & Recurring Hold demo
│   ├── context/
│   │   └── FreshFlowContext.tsx  # Shared real-time state & localStorage persistence
│   ├── data/
│   │   └── mockData.ts           # Top 10 Yamabuki deli SKUs, weather factors & seed logs
│   ├── lib/
│   │   └── formulas.ts           # Demand, cost-floor markdown & CFO ROI formulas
│   └── types/
│       └── freshflow.ts          # Domain TypeScript interfaces
├── SPEC.md                       # Day 2 prototype specification & judging criteria
└── package.json
```
