'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  CloudRain,
  Coins,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFreshFlow } from '@/context/FreshFlowContext';
import { DEFAULT_CFO_PARAMS, WEATHER_LABELS } from '@/data/mockData';
import {
  CURRENT_FORECAST_ERROR_PCT,
  DEFAULT_COST_RATE,
  DISPOSAL_FEE_PER_KG,
  OTHERS_WASTE_RATE_PCT,
  VETERAN_WASTE_RATE_PCT,
  calculateCfoSimulation,
  calculateMarkdownRecommendation,
  formatManYen,
  formatMarkdownBadgeOnly,
  formatYen,
} from '@/lib/formulas';

const SENSITIVITY_WASTE_RATES = [10, 15, 20, 25, 30] as const;

type TooltipValue = number | string | ReadonlyArray<number | string> | undefined;

export function CfoSimulator() {
  const {
    state,
    isHydrated,
    toggleSuddenRainRecovery,
    setIsLast60Minutes,
    updateCfoParams,
  } = useFreshFlow();

  const locale = state.locale;
  const isEn = locale === 'en';
  const isSuddenRainActive = state.actualWeather1830 === 'sudden_rain';

  const skuRecommendations = useMemo(
    () =>
      state.items.map((item) => ({
        item,
        recommendation: calculateMarkdownRecommendation(
          item,
          state.forecastWeather,
          state.actualWeather1830,
          state.isLast60Minutes
        ),
      })),
    [
      state.items,
      state.forecastWeather,
      state.actualWeather1830,
      state.isLast60Minutes,
    ]
  );

  const triggeredSkuCount = useMemo(
    () =>
      skuRecommendations.filter(
        ({ recommendation }) => recommendation.suggestedDiscount > 0
      ).length,
    [skuRecommendations]
  );

  const activeAvoidedDisposalCost = useMemo(
    () =>
      skuRecommendations.reduce(
        (sum, { recommendation }) =>
          recommendation.suggestedDiscount > 0
            ? sum + recommendation.avoidedDisposalCost
            : sum,
        0
      ),
    [skuRecommendations]
  );

  const potentialSuddenRainDisposalCost = useMemo(
    () =>
      state.items.reduce((sum, item) => {
        const rec = calculateMarkdownRecommendation(
          item,
          state.forecastWeather,
          'sudden_rain',
          false
        );
        return rec.suggestedDiscount > 0 ? sum + rec.avoidedDisposalCost : sum;
      }, 0),
    [state.items, state.forecastWeather]
  );

  const simulation = useMemo(
    () =>
      calculateCfoSimulation(
        state.cfoParams,
        state.items,
        state.forecastWeather,
        state.actualWeather1830,
        state.isLast60Minutes
      ),
    [
      state.cfoParams,
      state.items,
      state.forecastWeather,
      state.actualWeather1830,
      state.isLast60Minutes,
    ]
  );

  const breakdownChartData = useMemo(
    () => [
      {
        name: isEn ? 'Waste Savings' : '廃棄削減効果',
        manYen: Math.round(simulation.annual85StoreWasteSavings / 10_000),
        fill: '#059669',
      },
      {
        name: isEn ? 'Markdown (50%)' : '見切り削減(50%保守)',
        manYen: Math.round(simulation.annual85StoreMarkdownSavings / 10_000),
        fill: '#0284c7',
      },
      {
        name: isEn ? 'Cannibalisation' : 'カニバリ控除',
        manYen: -Math.round(
          simulation.annual85StoreCannibalisationDeduction / 10_000
        ),
        fill: '#e11d48',
      },
      {
        name: isEn ? 'Net Annual Value' : '最終年間純効果',
        manYen: Math.round(simulation.annual85StoreNetValue / 10_000),
        fill: '#0f172a',
      },
    ],
    [simulation, isEn]
  );

  const sensitivityChartData = useMemo(
    () =>
      SENSITIVITY_WASTE_RATES.map((rate) => {
        const scenario = calculateCfoSimulation(
          {
            ...state.cfoParams,
            wasteReductionPct: rate,
          },
          state.items,
          state.forecastWeather,
          state.actualWeather1830,
          state.isLast60Minutes
        );
        return {
          rate,
          label: `${rate}%`,
          netManYen: Math.round(scenario.annual85StoreNetValue / 10_000),
          isCurrent: state.cfoParams.wasteReductionPct === rate,
        };
      }),
    [
      state.cfoParams,
      state.items,
      state.forecastWeather,
      state.actualWeather1830,
      state.isLast60Minutes,
    ]
  );

  const isDefaultParams =
    state.cfoParams.wasteReductionPct === DEFAULT_CFO_PARAMS.wasteReductionPct &&
    state.cfoParams.markdownReductionPct ===
      DEFAULT_CFO_PARAMS.markdownReductionPct &&
    state.cfoParams.cannibalisationDeductionPct ===
      DEFAULT_CFO_PARAMS.cannibalisationDeductionPct;

  const grossMarginPct = Math.round((1 - DEFAULT_COST_RATE) * 100);
  const costRatePct = Math.round(DEFAULT_COST_RATE * 100);
  const packDisposalFee = Math.round(0.4 * DISPOSAL_FEE_PER_KG);

  return (
    <div className="space-y-6">
      {/* Section A: 2-Stage Weather Forecast Miss Recovery Simulator (Judge Q2) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <CloudRain className="h-3.5 w-3.5" />
              <span>
                {isEn
                  ? '2-Stage Weather Forecast Miss Recovery'
                  : '2-Stage Weather Forecast Miss Recovery Simulator'}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-slate-900 sm:text-xl">
              {isEn
                ? '2-Stage Weather Forecast Miss Recovery Simulator'
                : '2段階・天気予報外れリカバリーシミュレーター'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isEn
                ? 'Validates the prior-day production plan against early markdown recovery triggered by an 18:30 live weather shift.'
                : '前日予報に基づく製造計画と、当日18:30の実測天候ズレ検知による早期見切りリカバリー効果を検証します。'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleSuddenRainRecovery}
              className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                isSuddenRainActive
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {isSuddenRainActive ? (
                <CloudRain className="h-4 w-4 shrink-0" />
              ) : (
                <Sun className="h-4 w-4 shrink-0" />
              )}
              <span>
                {isEn
                  ? 'Forecast: Sunny → 18:30: Sudden Rain'
                  : '前日予報：晴れ → 18:30実測：急な雨'}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  isSuddenRainActive
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-200/80 text-amber-950'
                }`}
              >
                {isSuddenRainActive
                  ? isEn
                    ? 'ACTIVE ON'
                    : '発動中 ON'
                  : isEn
                    ? 'TOGGLE OFF'
                    : '切替 OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsLast60Minutes(!state.isLast60Minutes)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-all ${
                state.isLast60Minutes
                  ? 'border-rose-600 bg-rose-600 text-white shadow-sm hover:bg-rose-700'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                {isEn ? 'Final 60 Min (50% Tier)' : '閉店60分前 (50%引解禁)'}
              </span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
                  state.isLast60Minutes
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {state.isLast60Minutes ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* 2-Stage Flow */}
        <div className="mt-5 grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isEn ? 'Stage 1 · Prior-Day 17:00 Plan' : 'Stage 1 · 前日17:00計画'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                {WEATHER_LABELS[state.forecastWeather][locale]}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-800">
              {isEn
                ? `Production plan locked from prior-day forecast (${WEATHER_LABELS[state.forecastWeather].en})`
                : `前日予報（${WEATHER_LABELS[state.forecastWeather].ja}）に基づき製造計画を確定`}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isEn
                ? 'Uses 4-week same-weekday full-price sales (excluding half-price sell-outs) + QR pre-orders to curb over-production.'
                : '4週同曜日の定価販売実績（半額消化分を除外）＋QR事前予約数を反映し、過大製造を抑制。'}
            </p>
          </div>

          <div className="flex items-center justify-center py-1 md:px-1">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                isSuddenRainActive || state.isLast60Minutes
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                  : 'border-slate-200 bg-slate-100 text-slate-400'
              }`}
            >
              <ArrowRight className="h-4 w-4 rotate-90 md:rotate-0" />
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 transition-colors ${
              isSuddenRainActive
                ? 'border-indigo-300 bg-indigo-50/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                {isEn
                  ? 'Stage 2 · 18:30 Live Recovery'
                  : 'Stage 2 · 18:30実測リカバリー'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                  isSuddenRainActive
                    ? 'bg-indigo-600 text-white ring-indigo-600'
                    : 'bg-white text-slate-700 ring-slate-200'
                }`}
              >
                {isSuddenRainActive ? (
                  <CloudRain className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                )}
                {WEATHER_LABELS[state.actualWeather1830][locale]}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-900">
              {isEn
                ? `Detected ${WEATHER_LABELS[state.actualWeather1830].en} at 18:30: auto-proposing early 20% / 30% markdowns by leftover qty (10% eliminated)`
                : `実測天気（${WEATHER_LABELS[state.actualWeather1830].ja}）を検知し、残数に応じて早期 20% / 30% 見切りを自動提案（10%引は廃止）`}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {state.isLast60Minutes
                ? isEn
                  ? 'Final 60-min mode active: 50% tier unlocked with the 52% cost-floor guardrail based on remaining stock.'
                  : '閉店60分前モード有効：残数に応じて原価下限ガード付き50%引を解禁しています。'
                : isEn
                  ? 'Enforces the 52% cost-floor guardrail automatically, protecting gross margin while avoiding waste.'
                  : '原価率52%を下回らない安全価格ガードを自動適用し、粗利を守りながら廃棄を回避。'}
            </p>
          </div>
        </div>

        {/* Live Weather Recovery Metrics */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <p className="text-xs font-medium text-slate-500">
              {isEn ? 'Markdown-Triggered SKUs' : '早期見切り発動SKU数'}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {triggeredSkuCount}{' '}
              <span className="text-sm font-medium text-slate-500">
                / {state.items.length} {isEn ? 'SKUs' : '品目'}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isEn
                ? 'Active tiers (20% / 30% / 50%)'
                : 'Triggered SKUs (20% / 30% / 50%)'}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <p className="text-xs font-medium text-emerald-800">
              {isEn ? 'Daily Store Net Recovery' : '本日1店舗リカバリー純効果'}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
              {formatYen(simulation.weatherRecoveryDailySavingsPerStore, locale)}
            </p>
            <p className="mt-1 text-xs text-emerald-700/80">
              {isEn ? 'Margin + avoided disposal fee' : 'Daily Store Net Recovery'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <p className="text-xs font-medium text-slate-500">
              {isEn
                ? 'Avoided Disposal Fee (10 SKUs)'
                : '10品目の廃棄処理費回避額'}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {formatYen(activeAvoidedDisposalCost, locale)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {triggeredSkuCount === 0
                ? isEn
                  ? `Potential w/ Sudden Rain: ${formatYen(potentialSuddenRainDisposalCost, 'en')}`
                  : `急な雨発動時の潜在回避額 ${formatYen(potentialSuddenRainDisposalCost, 'ja')}`
                : isEn
                  ? `Based on ¥${DISPOSAL_FEE_PER_KG}/kg disposal fee`
                  : `廃棄処分費 ¥${DISPOSAL_FEE_PER_KG}/kg 基準`}
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
            <p className="text-xs font-medium text-indigo-800">
              {isEn
                ? 'Annual 85-Store Sudden Rain Impact'
                : '年間85店舗換算・急な雨リカバリー効果'}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-indigo-700">
              {formatManYen(
                simulation.weatherRecoveryAnnual85StoreSavings,
                locale
              )}
            </p>
            <p className="mt-1 text-xs text-indigo-700/80">
              {isEn
                ? '45 sudden-rain evenings/yr × 85 stores'
                : 'Annual 85-Store Sudden Rain Impact'}
            </p>
          </div>
        </div>

        {/* Compact SKU Recovery Table */}
        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <span className="text-xs font-bold text-slate-700">
              {isEn
                ? '18:30 SKU-Level Recovery & Cost-Floor Guardrail (10 SKUs)'
                : '18:30時点 SKU別リカバリー提案・原価下限ガード一覧（10品目）'}
            </span>
            <span className="text-xs text-slate-500">
              {isEn
                ? 'Allowed Tiers: Full Price / 20% / 30% / 50% OFF (10% eliminated)'
                : '許可割引率：定価 / 20%引 / 30%引 / 50%引（10%刻み廃止）'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-white text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">
                    {isEn ? 'SKU' : '品目 (SKU)'}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {isEn ? 'List Price' : '定価'}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {isEn ? '18:30 Leftover' : '18:30残数'}
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    {isEn ? 'AI Markdown' : 'AI推奨見切り'}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {isEn ? 'Discounted Price' : '見切り後売価'}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {isEn ? 'Cost Floor (52%)' : '原価下限(52%)'}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {isEn ? 'Est. Net Recovery' : '期待リカバリー純額'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {skuRecommendations.map(({ item, recommendation }) => {
                  const discount = recommendation.suggestedDiscount;
                  const badgeStyle =
                    discount === 50
                      ? 'bg-rose-100 text-rose-800 ring-rose-300'
                      : discount === 30
                        ? 'bg-amber-100 text-amber-800 ring-amber-300'
                        : discount === 20
                          ? 'bg-indigo-100 text-indigo-800 ring-indigo-300'
                          : 'bg-slate-100 text-slate-600 ring-slate-200';

                  return (
                    <tr
                      key={item.id}
                      className={
                        discount > 0 ? 'bg-indigo-50/30' : 'hover:bg-slate-50/70'
                      }
                    >
                      <td className="px-3 py-2 font-medium text-slate-900">
                        <div>{isEn ? item.nameEn : item.name}</div>
                        <div className="text-[11px] font-normal text-slate-400">
                          {isEn ? item.name : item.nameEn}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                        {formatYen(item.price, locale)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums font-medium text-slate-800">
                        {item.leftoverQty1830}
                        {isEn ? ' pcs' : '個'}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${badgeStyle}`}
                        >
                          {formatMarkdownBadgeOnly(recommendation, locale)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-900">
                        {formatYen(recommendation.discountedPrice, locale)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          {formatYen(recommendation.costFloorPrice, locale)}
                          {recommendation.isCostFloorSafe && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold text-emerald-700">
                        {recommendation.estimatedNetRecoveryYen > 0
                          ? formatYen(
                              recommendation.estimatedNetRecoveryYen,
                              locale
                            )
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section B: 4 CFO Headline KPI Cards */}
      <section aria-label={isEn ? 'CFO Headline KPIs' : 'CFO主要KPI'}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEn
                ? 'CFO Financial Impact Simulation (Conservative Baseline)'
                : 'CFO 財務インパクト試算（保守的ベースライン）'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEn
                ? 'Executive Financial Impact · Pilot & Full 85-Store Rollout'
                : 'エグゼクティブ財務試算 · パイロット5店舗 & 全85店舗展開'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {isEn
                  ? '5-Store 12-Week Pilot Net Value'
                  : '5店舗 12週間パイロット純効果'}
              </span>
              <Building2 className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-slate-900">
              {formatManYen(simulation.pilot5Store12WkNetValue, locale)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {isEn
                ? `Gross benefit: ${formatManYen(simulation.pilot5Store12WkGrossBenefit, locale)}`
                : `総効果 ${formatManYen(simulation.pilot5Store12WkGrossBenefit, locale)}（控除前）`}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-800">
                {isEn ? 'Annual 85-Store Net Value' : '全85店舗 年間純効果'}
              </span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-emerald-700">
              {formatManYen(simulation.annual85StoreNetValue, locale)}
            </p>
            <p className="mt-1.5 text-xs text-emerald-700/80">
              {isEn
                ? 'After cannibalisation & stockout deduction'
                : 'カニバリ・機会損失控除後の純増効果'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {isEn ? 'Operating Profit Impact' : '営業利益インパクト'}
              </span>
              <BarChart3 className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-indigo-700">
              +{simulation.operatingProfitImpactPct}%
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {isEn
                ? 'Lift vs. ¥870M operating profit'
                : '全社営業利益 8.7億円対比の押し上げ率'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {isEn ? 'Per-Store ROI' : '店舗あたりROI'}
              </span>
              <Coins className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-slate-900">
              {simulation.storeRoiMultiple}
              {isEn ? 'x' : '倍'}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              {isEn
                ? '¥50k/mo → Annual net return '
                : '月額¥5万円 → 年間純リターン '}
              <span className="font-semibold text-slate-900">
                {formatManYen(simulation.storeAnnualReturnYen, locale)}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Section C: Interactive Conservative Sliders */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {isEn
                  ? 'Sensitivity Parameters (Conservative Model)'
                  : '感度パラメータ調整（保守的評価モデル）'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEn
                  ? 'Interactive Conservative Assumptions · Adjust to test downside & upside'
                  : '保守的前提を調整し、ダウンサイド／アップサイドを検証'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateCfoParams({ ...DEFAULT_CFO_PARAMS })}
            disabled={isDefaultParams}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>
              {isEn
                ? 'Reset Conservative Defaults (20% / 15% / 25%)'
                : '標準保守値に戻す (20% / 15% / 25%)'}
            </span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Slider 1: Waste Reduction */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="slider-waste-reduction"
                className="text-sm font-bold text-slate-800"
              >
                {isEn ? 'Waste Reduction Rate' : '廃棄削減率 (Waste Reduction)'}
              </label>
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-sm font-bold tabular-nums text-emerald-800">
                {state.cfoParams.wasteReductionPct}%
              </span>
            </div>
            <input
              id="slider-waste-reduction"
              type="range"
              min={5}
              max={40}
              step={1}
              value={state.cfoParams.wasteReductionPct}
              onChange={(e) =>
                updateCfoParams({
                  wasteReductionPct: Number(e.target.value),
                })
              }
              className="mt-3 h-2 w-full cursor-pointer accent-emerald-600"
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
              <span>5%</span>
              <span>{isEn ? 'Default 20%' : '標準 20%'}</span>
              <span>40%</span>
            </div>
          </div>

          {/* Slider 2: Markdown Reduction */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="slider-markdown-reduction"
                className="text-sm font-bold text-slate-800"
              >
                {isEn
                  ? 'Markdown Loss Reduction'
                  : '見切りロス削減率 (Markdown)'}
              </label>
              <span className="rounded-md bg-sky-100 px-2 py-0.5 text-sm font-bold tabular-nums text-sky-800">
                {state.cfoParams.markdownReductionPct}%
              </span>
            </div>
            <div className="mt-1.5">
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                {isEn
                  ? 'Conservative: Only 50% of gain counted'
                  : '保守的評価：効果の50%のみ計上'}
              </span>
            </div>
            <input
              id="slider-markdown-reduction"
              type="range"
              min={5}
              max={35}
              step={1}
              value={state.cfoParams.markdownReductionPct}
              onChange={(e) =>
                updateCfoParams({
                  markdownReductionPct: Number(e.target.value),
                })
              }
              className="mt-2.5 h-2 w-full cursor-pointer accent-sky-600"
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
              <span>5%</span>
              <span>{isEn ? 'Default 15%' : '標準 15%'}</span>
              <span>35%</span>
            </div>
          </div>

          {/* Slider 3: Cannibalisation Deduction */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="slider-cannibalisation"
                className="text-sm font-bold text-slate-800"
              >
                {isEn ? 'Cannibalisation Deduction' : '機会損失・カニバリ控除'}
              </label>
              <span className="rounded-md bg-rose-100 px-2 py-0.5 text-sm font-bold tabular-nums text-rose-800">
                {state.cfoParams.cannibalisationDeductionPct}%
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {isEn
                ? 'Cannibalisation & Stockout Deduction'
                : 'カニバリゼーション・欠品機会損失控除'}
            </p>
            <input
              id="slider-cannibalisation"
              type="range"
              min={0}
              max={50}
              step={5}
              value={state.cfoParams.cannibalisationDeductionPct}
              onChange={(e) =>
                updateCfoParams({
                  cannibalisationDeductionPct: Number(e.target.value),
                })
              }
              className="mt-2.5 h-2 w-full cursor-pointer accent-rose-600"
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
              <span>0%</span>
              <span>{isEn ? 'Default 25%' : '標準 25%'}</span>
              <span>50%</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section D: 2 Recharts Visualizations (guarded by isHydrated) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              {isEn
                ? '85-Store Annual Value Bridge (¥M)'
                : '年間85店舗 純効果の内訳 (万円)'}
            </h3>
            <p className="text-xs text-slate-500">
              {isEn
                ? 'Waste Savings + Markdown Savings (50%) − Cannibalisation Deduction'
                : '85-Store Annual Value Bridge · 廃棄削減 + 見切り削減(50%) − カニバリ控除'}
            </p>
          </div>

          {!isHydrated ? (
            <div className="h-[280px] w-full animate-pulse rounded-xl bg-slate-100" />
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={breakdownChartData}
                  margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(val: number) =>
                      isEn ? `¥${Math.round(val / 100)}M` : `${val.toLocaleString()}万`
                    }
                  />
                  <ReferenceLine y={0} stroke="#94a3b8" />
                  <Tooltip
                    formatter={(value: TooltipValue) => {
                      const num = Number(value ?? 0);
                      return isEn
                        ? [formatManYen(num * 10_000, 'en'), 'Amount']
                        : [`${num.toLocaleString('ja-JP')} 万円`, '金額'];
                    }}
                    contentStyle={{
                      borderRadius: '0.75rem',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="manYen" radius={[6, 6, 0, 0]} maxBarSize={56}>
                    {breakdownChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 2: Sensitivity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isEn
                  ? 'Sensitivity: 85-Store Net Value by Waste Reduction (¥M)'
                  : '感度分析：廃棄削減率シナリオ別の年間85店舗純効果 (万円)'}
              </h3>
              <p className="text-xs text-slate-500">
                {isEn
                  ? `Sensitivity Across 10%–30% Waste Reduction (Current: ${state.cfoParams.wasteReductionPct}%)`
                  : `Sensitivity Across 10%–30% Waste Reduction（現在設定：${state.cfoParams.wasteReductionPct}%）`}
              </p>
            </div>
          </div>

          {!isHydrated ? (
            <div className="h-[280px] w-full animate-pulse rounded-xl bg-slate-100" />
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={sensitivityChartData}
                  margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#475569' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(val: number) =>
                      isEn ? `¥${Math.round(val / 100)}M` : `${val.toLocaleString()}万`
                    }
                  />
                  <Tooltip
                    formatter={(value: TooltipValue) => {
                      const num = Number(value ?? 0);
                      return isEn
                        ? [
                            formatManYen(num * 10_000, 'en'),
                            '85-Store Net Value',
                          ]
                        : [
                            `${num.toLocaleString('ja-JP')} 万円`,
                            '年間85店舗純効果',
                          ];
                    }}
                    contentStyle={{
                      borderRadius: '0.75rem',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="netManYen"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={52}
                  >
                    {sensitivityChartData.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={entry.isCurrent ? '#4f46e5' : '#94a3b8'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Section E: Cost-Floor Guardrail & Supermarket Yamabuki Benchmarks Card */}
      <section className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-slate-100 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white sm:text-lg">
                {isEn
                  ? 'Cost-Floor Guardrail & Supermarket Yamabuki Benchmarks'
                  : '原価下限ガードレール & スーパーやまぶき 基準ベンチマーク'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'Operational guardrails and chain-wide baseline metrics'
                  : 'Cost-Floor Guardrail & Supermarket Yamabuki Operational Benchmarks'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-4">
            <p className="text-xs font-semibold text-emerald-300">
              {isEn
                ? 'Deli Margin & Cost Guardrail'
                : '惣菜粗利率・原価ガードレール'}
            </p>
            <p className="mt-1.5 text-xl font-bold text-white">
              {isEn
                ? `Margin ${grossMarginPct}% / Cost ${costRatePct}%`
                : `粗利率 ${grossMarginPct}% / 原価率 ${costRatePct}%`}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {isEn
                ? `Automatically blocks markdown prices below ${costRatePct}% of list price (cost floor) to prevent below-cost selling.`
                : `売価の${costRatePct}%（原価下限）を下回る見切り価格をシステム側で自動ブロックし、赤字販売を防止します。`}
            </p>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-4">
            <p className="text-xs font-semibold text-sky-300">
              {isEn ? 'Disposal Fee Economics' : '廃棄処分費の経済性'}
            </p>
            <p className="mt-1.5 text-xl font-bold text-white">
              {isEn
                ? `¥${DISPOSAL_FEE_PER_KG}/kg (~¥${packDisposalFee}/pack)`
                : `¥${DISPOSAL_FEE_PER_KG}/kg（約¥${packDisposalFee}/パック）`}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {isEn
                ? `Each 0.4 kg pack incurs ~¥${packDisposalFee} in industrial waste disposal fees. Early clearance recovers cost and cuts disposal fees.`
                : `1パック0.4kgあたり約¥${packDisposalFee}の産業廃棄処理費が発生。早期売り切りは原価回収に加え処分費も削減します。`}
            </p>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-4">
            <p className="text-xs font-semibold text-amber-300">
              {isEn
                ? 'Store Skill Gap & Forecast Error'
                : '店舗間スキル格差 & 予測誤差'}
            </p>
            <p className="mt-1.5 text-xl font-bold text-white">
              {isEn
                ? `Veteran ${VETERAN_WASTE_RATE_PCT}% vs Others ${OTHERS_WASTE_RATE_PCT}%`
                : `熟練 ${VETERAN_WASTE_RATE_PCT}% vs 一般 ${OTHERS_WASTE_RATE_PCT}%`}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {isEn
                ? `Current manual forecast error is ±${CURRENT_FORECAST_ERROR_PCT}%. Veteran intuition is captured as structured tags to standardize all stores.`
                : `現行の手作業予測誤差は ±${CURRENT_FORECAST_ERROR_PCT}%。熟練チーフの勘を構造化タグ化して全店へ平準化します。`}
            </p>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>
                {isEn ? 'Markdown Tier Design' : '見切り刻みの設計意図'}
              </span>
            </div>
            <p className="mt-1.5 text-xl font-bold text-white">
              {isEn ? 'No 10% · Only 20/30/50%' : '10%廃止 · 20/30/50%のみ'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {isEn
                ? '10% step is removed to avoid wait-for-discount behavior and relabeling labor. Only 20%/30% early tiers, with 50% reserved for the final 60 min.'
                : '10%引は買い控えと貼替工数を生むため廃止。20%/30%の早期下方提示のみとし、50%引は閉店60分前のみ解禁します。'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CfoSimulator;
