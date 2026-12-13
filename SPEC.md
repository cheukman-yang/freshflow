# FreshFlow Day 2 Prototype Specification (SPEC.md)

## 1. Goal & Judging Criteria
Build a working Next.js (App Router, TypeScript, Tailwind CSS) prototype for **FreshFlow** (Supermarket Yamabuki deli waste & markdown optimization).
This must NOT be a static AI mockup: all numbers, overrides, weather toggles, and QR pre-orders must dynamically recalculate and persist in `localStorage`.

### 4 Judge Questions to Answer Directly in the UI
1. **Vs. Standard Analytics:** Exclude half-price sell-outs from full-price demand; capture & learn chief's 1-tap override reasons (tacit knowledge).
2. **Weather Forecast Miss:** 2-stage recovery — previous evening forecast sets cooking plan, 18:30 actual weather recalculates markdowns.
3. **"Previous Day's Data" Misunderstanding:** Explicitly show a breakdown bar using **4-week same-weekday average** (NOT yesterday's sales).
4. **Why AI:** AI (`ai&` API with instant local fallback) interprets unstructured chief notes (e.g., school sports day, nearby sale) and updates the next forecast & 1-line rationale.

## 2. Tech Stack & Shared Architecture
- **Framework:** Next.js App Router (`src/`), TypeScript, Tailwind CSS, `lucide-react`, `recharts`, `openai`
- **State:** React Context (`src/context/FreshFlowContext.tsx`) backed by `localStorage` so all 3 views sync in real time.
- **AI API:** `src/app/api/ai/route.ts` using `openai` SDK with `baseURL: "https://api.aiand.com/v1"` and `apiKey: process.env.AIAND_API_KEY`. Must include a fast deterministic Japanese fallback if the API key is missing or times out (>3s).
- **UI/UX:** Clean Japanese UI (with concise English subtitles where helpful). Large touch targets for part-time staff (avg. age 56, ≤30 min/day constraint).

## 3. Core Domain Data & Formulas (`src/types/freshflow.ts`, `src/data/mockData.ts`, `src/lib/formulas.ts`)
- **Top 10 Deli Items:** 唐揚げ弁当 (¥398), 鮭のり弁当 (¥428), ロースかつ重 (¥498), 鶏五目おにぎりセット (¥328), コロッケ＆メンチ盛合せ (¥298), ポテトサラダ大 (¥258), 焼きそばパック (¥358), 幕の内弁当 (¥548), チキン南蛮弁当 (¥458), 助六寿司 (¥398).
- **Cost & Waste Baselines:** Deli gross margin 48% (cost floor ~52%), disposal fee ¥95/kg (~¥38 per 0.4kg pack), veteran chief waste 3.2% vs. others 6.3%, current forecast error ±27%.
- **Manufacturing Plan Formula:**
  `recommendedQty = Math.round(fourWeekSameWeekdayAvgExclHalfPrice * weatherFactor * eventFactor) + oneTimePreorders + recurringPreorders`
- **2-Stage Markdown Logic (Downward-only, NO 10%):**
  - Allowed discounts: `0%`, `20%`, `30%`, `50%` (never above full price; `50%` only in the last 60 minutes).
  - Backend cost-floor guardrail: enforce `price * (1 - discount) >= cost` (52% deli cost) while displaying clear % stickers.
  - Weather-miss recovery: if `actualWeather === 'sudden_rain'` and `leftoverQty` exceeds threshold at 18:30, trigger early `20%` or `30%` markdown to prevent waste.
- **CFO Net-Value Simulator:**
  - Sliders: Waste Reduction (default 20%), Markdown Reduction (default 15%, counted at 50% for conservatism), Cannibalisation/Lost Sales Deduction (default 25%).
  - Outputs: 5-store 12-week Pilot Net Value (baseline ~¥2.7M), 85-store Annual Net Value (baseline ~¥200M, ~23% of operating profit), Store ROI (¥50k/mo cost → ~¥2.6M/yr return, ~4x).

## 4. Swarm Agent File Ownership (4 Parallel Agents)
- **Agent 1 (Core Data, Formulas, Context & API):**
  - `src/types/freshflow.ts`
  - `src/data/mockData.ts`
  - `src/lib/formulas.ts`
  - `src/context/FreshFlowContext.tsx`
  - `src/app/api/ai/route.ts`
- **Agent 2 (Chief Tablet UI):**
  - `src/components/ChiefTablet.tsx`
  - Includes: 17:00 Plan tab (breakdown bar: 4-wk same-weekday avg + weather + event + one-time/recurring pre-orders; 1-tap override + reason buttons + free memo → calls `/api/ai` and updates rationale & next forecast) & 18:30 Markdown tab (leftover input, 0/20/30/50% suggestion, cost-floor badge, label preview).
- **Agent 3 (CFO & Weather Recovery Simulator):**
  - `src/components/CfoSimulator.tsx`
  - Includes: "Forecast: Sunny → 18:30 Actual: Sudden Rain" toggle, waste/markdown/cannibalisation sliders, Recharts bar/sensitivity chart, 5-store & 85-store KPI cards, cost-floor explanation.
- **Agent 4 (QR Pre-order & Main Integration):**
  - `src/components/QrPreorder.tsx` (Entry framed as "Sold-out shelf bottom QR / Receipt QR", 14:00 cutoff, full price, **free weekly recurring reservation toggle** with 1-tap skip, issues pickup number & increments ChiefTablet's `oneTimePreorders` / `recurringPreorders` live).
  - `src/app/page.tsx` & `src/app/layout.tsx` (Wrap in `FreshFlowProvider`, top navigation switching smoothly between Chief Tablet / CFO Simulator / QR Pre-order, plus a "Reset Demo Data" button).
