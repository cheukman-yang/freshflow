'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cloud,
  CloudLightning,
  CloudRain,
  Loader2,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  TrendingDown,
} from 'lucide-react';
import { useFreshFlow } from '@/context/FreshFlowContext';
import {
  CATEGORY_LABELS,
  OVERRIDE_REASONS,
  WEATHER_LABELS,
} from '@/data/mockData';
import {
  calculateMarkdownRecommendation,
  calculatePlanBreakdown,
  CURRENT_FORECAST_ERROR_PCT,
  formatMarkdownBadgeOnly,
  formatMarkdownTierLabel,
  formatYen,
  OTHERS_WASTE_RATE_PCT,
  VETERAN_WASTE_RATE_PCT,
} from '@/lib/formulas';
import type {
  AiSource,
  AllowedDiscount,
  DeliItem,
  Locale,
  OverrideReasonId,
  WeatherCondition,
} from '@/types/freshflow';

function isLiveAiSource(source?: AiSource): boolean {
  return source === 'ai& Live AI' || source === 'aiand';
}

export interface ChiefTabletProps {
  initialSubTab?: 'plan' | 'markdown';
}

type PlanWeatherOption = Extract<WeatherCondition, 'sunny' | 'cloudy' | 'rainy'>;

const PLAN_WEATHER_OPTIONS: PlanWeatherOption[] = ['sunny', 'cloudy', 'rainy'];
const DRAFT_DELTA_PRESETS = [-5, -2, -1, 0, 1, 2, 5] as const;

function WeatherIcon({
  weather,
  className = 'h-5 w-5',
}: {
  weather: WeatherCondition;
  className?: string;
}) {
  switch (weather) {
    case 'sunny':
      return <Sun className={className} />;
    case 'cloudy':
      return <Cloud className={className} />;
    case 'rainy':
      return <CloudRain className={className} />;
    case 'sudden_rain':
      return <CloudLightning className={className} />;
  }
}

function formatSignedCount(value: number, isEn: boolean): string {
  const unit = isEn ? ' pcs' : '個';
  if (value > 0) return `+${value}${unit}`;
  if (value < 0) return `${value}${unit}`;
  return `0${unit}`;
}

function formatLogTimestamp(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getStickerStyle(discount: AllowedDiscount): {
  container: string;
  badge: string;
} {
  switch (discount) {
    case 50:
      return {
        container: 'border-rose-600 bg-rose-50 text-rose-950',
        badge: 'bg-rose-600 text-white',
      };
    case 30:
      return {
        container: 'border-orange-500 bg-orange-50 text-orange-950',
        badge: 'bg-orange-600 text-white',
      };
    case 20:
      return {
        container: 'border-amber-500 bg-amber-50 text-amber-950',
        badge: 'bg-amber-500 text-slate-950',
      };
    case 0:
      return {
        container: 'border-slate-300 bg-slate-50 text-slate-800',
        badge: 'bg-slate-700 text-white',
      };
  }
}

export function ChiefTablet({
  initialSubTab = 'plan',
}: ChiefTabletProps) {
  const {
    state,
    setForecastWeather,
    toggleSuddenRainRecovery,
    setIsLast60Minutes,
    adjustItemManualDelta,
    submitChiefOverride,
    setLeftoverQty1830,
    applyMarkdownDiscount,
  } = useFreshFlow();

  const locale = state.locale;
  const isEn = locale === 'en';
  const unitLabel = isEn ? 'pcs' : '個';

  const [activeSubTab, setActiveSubTab] = useState<'plan' | 'markdown'>(
    initialSubTab
  );
  const [selectedItemId, setSelectedItemId] = useState<string>('karaage-bento');
  const [draftDelta, setDraftDelta] = useState<number>(0);
  const [selectedReasonId, setSelectedReasonId] =
    useState<OverrideReasonId>('sports_day');
  const [memo, setMemo] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitBanner, setSubmitBanner] = useState<string | null>(null);

  const selectedItem: DeliItem = useMemo(
    () =>
      state.items.find((item) => item.id === selectedItemId) ?? state.items[0],
    [state.items, selectedItemId]
  );

  const selectedReason = useMemo(
    () =>
      OVERRIDE_REASONS.find((r) => r.id === selectedReasonId) ??
      OVERRIDE_REASONS[0],
    [selectedReasonId]
  );

  const planSummary = useMemo(() => {
    let totalRecommended = 0;
    let totalOneTimePreorders = 0;
    let totalRecurringPreorders = 0;
    let totalBaseDemand = 0;
    let totalYesterdaySales = 0;

    const breakdownsById = new Map<
      string,
      ReturnType<typeof calculatePlanBreakdown>
    >();

    for (const item of state.items) {
      const b = calculatePlanBreakdown(item, state.forecastWeather);
      breakdownsById.set(item.id, b);
      totalRecommended += b.recommendedQty;
      totalOneTimePreorders += b.oneTimePreorders;
      totalRecurringPreorders += b.recurringPreorders;
      totalBaseDemand += b.baseDemand;
      totalYesterdaySales += item.yesterdaySales;
    }

    return {
      totalRecommended,
      totalOneTimePreorders,
      totalRecurringPreorders,
      totalPreorders: totalOneTimePreorders + totalRecurringPreorders,
      totalBaseDemand,
      totalYesterdaySales,
      breakdownsById,
    };
  }, [state.items, state.forecastWeather]);

  const selectedBreakdown = useMemo(
    () => calculatePlanBreakdown(selectedItem, state.forecastWeather),
    [selectedItem, state.forecastWeather]
  );

  const previewRecommendedQty = Math.max(
    0,
    selectedBreakdown.recommendedQty + draftDelta
  );
  const previewManualDelta = selectedBreakdown.chiefManualDelta + draftDelta;

  const latestLogForSelectedItem = useMemo(
    () => state.overrideLogs.find((log) => log.itemId === selectedItem.id),
    [state.overrideLogs, selectedItem.id]
  );

  const markdownSummary = useMemo(() => {
    let totalLeftover = 0;
    let discountItemCount = 0;
    let rainTriggeredCount = 0;
    let totalAvoidedDisposalCost = 0;
    let totalEstimatedRecovery = 0;

    const recsById = new Map<
      string,
      ReturnType<typeof calculateMarkdownRecommendation>
    >();

    for (const item of state.items) {
      const rec = calculateMarkdownRecommendation(
        item,
        state.forecastWeather,
        state.actualWeather1830,
        state.isLast60Minutes
      );
      recsById.set(item.id, rec);
      totalLeftover += item.leftoverQty1830;
      if (rec.suggestedDiscount > 0) {
        discountItemCount += 1;
        totalAvoidedDisposalCost += rec.avoidedDisposalCost;
      }
      if (rec.isWeatherRecoveryTriggered) rainTriggeredCount += 1;
      totalEstimatedRecovery += rec.estimatedNetRecoveryYen;
    }

    return {
      totalLeftover,
      discountItemCount,
      rainTriggeredCount,
      totalAvoidedDisposalCost,
      totalEstimatedRecovery,
      recsById,
    };
  }, [
    state.items,
    state.forecastWeather,
    state.actualWeather1830,
    state.isLast60Minutes,
  ]);

  const handleSelectItem = (itemId: string) => {
    setSelectedItemId(itemId);
    setDraftDelta(0);
    setSubmitBanner(null);
  };

  const handleSelectReason = (reasonId: OverrideReasonId) => {
    const nextReason = OVERRIDE_REASONS.find((r) => r.id === reasonId);
    setSelectedReasonId(reasonId);
    if (!nextReason) return;

    const isDefaultOrEmpty =
      memo.trim() === '' ||
      OVERRIDE_REASONS.some(
        (r) =>
          r.defaultMemo === memo.trim() || r.defaultMemoEn === memo.trim()
      );
    if (isDefaultOrEmpty) {
      setMemo(isEn ? nextReason.defaultMemoEn : nextReason.defaultMemo);
    }
  };

  const handleNudgeDraftDelta = (step: number) => {
    setDraftDelta((prev) => {
      const minDelta = -selectedBreakdown.recommendedQty;
      return Math.max(minDelta, prev + step);
    });
  };

  const handlePresetDraftDelta = (preset: number) => {
    const minDelta = -selectedBreakdown.recommendedQty;
    setDraftDelta(Math.max(minDelta, preset));
  };

  const handleSubmitOverride = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitBanner(null);
    try {
      const effectiveMemo =
        memo.trim() ||
        (isEn ? selectedReason.defaultMemoEn : selectedReason.defaultMemo);
      const created = await submitChiefOverride({
        itemId: selectedItem.id,
        delta: draftDelta,
        reasonId: selectedReason.id,
        reasonLabel: selectedReason.label,
        reasonLabelEn: selectedReason.labelEn,
        memo: effectiveMemo,
      });
      setDraftDelta(0);
      if (created) {
        const displayName = isEn ? selectedItem.nameEn : selectedItem.name;
        setSubmitBanner(
          isEn
            ? `Confirmed override (${formatSignedCount(created.delta, true)}) for "${displayName}" and updated AI rationale.`
            : `「${displayName}」の修正（${formatSignedCount(created.delta, false)}）を確定し、AI根拠を更新しました。`
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const barPositiveSegments = useMemo(() => {
    const segments = [
      {
        key: 'base',
        label: isEn ? '4-Wk Avg (Excl. 50%)' : '4週平均(半額除外)',
        value: Math.max(0, selectedBreakdown.baseDemand),
        color: 'bg-slate-800',
      },
      {
        key: 'weather',
        label: isEn ? 'Weather Adj.' : '天気補正',
        value: Math.max(0, selectedBreakdown.weatherDelta),
        color: 'bg-sky-600',
      },
      {
        key: 'event',
        label: isEn ? 'AI / Event Adj.' : 'AI・イベント補正',
        value: Math.max(0, selectedBreakdown.eventDelta),
        color: 'bg-indigo-600',
      },
      {
        key: 'onetime',
        label: isEn ? 'QR One-Time' : 'QR通常予約',
        value: Math.max(0, selectedBreakdown.oneTimePreorders),
        color: 'bg-emerald-600',
      },
      {
        key: 'recurring',
        label: isEn ? 'QR Recurring' : 'QR定期予約',
        value: Math.max(0, selectedBreakdown.recurringPreorders),
        color: 'bg-teal-500',
      },
      {
        key: 'manual',
        label: isEn ? 'Chief Override' : 'チーフ手動修正',
        value: Math.max(0, previewManualDelta),
        color: 'bg-amber-500',
      },
    ];
    const total = segments.reduce((sum, s) => sum + s.value, 0);
    return { segments, total: Math.max(1, total) };
  }, [selectedBreakdown, previewManualDelta, isEn]);

  const isSuddenRainActive = state.actualWeather1830 === 'sudden_rain';

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 text-slate-900">
      {/* Top Sub-Tab Switch */}
      <div className="flex flex-col gap-3 rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            {isEn ? 'Yamabuki Deli Chief Tablet' : '惣菜チーフ業務端末'}
          </p>
          <h2 className="text-xl font-extrabold text-slate-950 sm:text-2xl">
            {activeSubTab === 'plan'
              ? isEn
                ? '17:00 Next-Day Production Plan & Tacit Knowledge'
                : '17:00 翌日製造計画・暗黙知入力'
              : isEn
                ? '18:30 Live Markdown & Waste Recovery'
                : '18:30 リアルタイム見切り・廃棄回避判断'}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label={
            isEn ? 'Chief Tablet Mode Switch' : 'チーフタブレット業務切替'
          }
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'plan'}
            onClick={() => setActiveSubTab('plan')}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 px-5 py-3 text-base font-extrabold transition ${
              activeSubTab === 'plan'
                ? 'border-slate-950 bg-slate-950 text-white shadow-sm'
                : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <ClipboardList className="h-5 w-5 shrink-0" />
            <span>
              {isEn ? '17:00 Production Plan' : '17:00 製造計画 (Plan)'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'markdown'}
            onClick={() => setActiveSubTab('markdown')}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 px-5 py-3 text-base font-extrabold transition ${
              activeSubTab === 'markdown'
                ? 'border-rose-700 bg-rose-700 text-white shadow-sm'
                : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Tag className="h-5 w-5 shrink-0" />
            <span>
              {isEn ? '18:30 Markdown' : '18:30 見切り判断 (Markdown)'}
            </span>
          </button>
        </div>
      </div>

      {activeSubTab === 'plan' ? (
        <div className="space-y-5">
          {/* Judge Q1 & Q3 Callout Banner + Live Forecast Weather Selector */}
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-900 px-3 py-1 text-xs font-bold text-amber-50">
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {isEn
                      ? 'Forecast Baseline Rule (Q1 & Q3 Safeguard)'
                      : '予測基準ルール（Q1・Q3対策）'}
                  </span>
                </div>
                <p className="text-base font-extrabold text-slate-950 sm:text-lg">
                  {isEn
                    ? 'Calculated from the 4-week same-weekday average (excluding half-price sell-outs) — never yesterday’s sales'
                    : '前日実績ではなく、過去4週間の同曜日平均（半額売切を除外）を基準に算出しています'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-100 px-3 py-1.5 font-bold text-emerald-950">
                    {isEn
                      ? `Baseline: 4-Wk Same-Weekday Avg (Excl. 50%) — ${planSummary.totalBaseDemand} pcs`
                      : `採用基準：4週同曜日平均(半額除外) 計${planSummary.totalBaseDemand}個`}
                  </span>
                  <span className="font-bold text-slate-600">vs</span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-500">
                    <span className="line-through">
                      {isEn
                        ? `Yesterday’s Sales (Ref. Only) — ${planSummary.totalYesterdaySales} pcs`
                        : `昨日の売上（参考・誤用防止）計${planSummary.totalYesterdaySales}個`}
                    </span>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-bold text-slate-700">
                      {isEn ? 'Excluded' : '算出不使用'}
                    </span>
                  </span>
                </div>
              </div>

              {/* Forecast Weather Toggle */}
              <div className="shrink-0 rounded-xl border-2 border-amber-300 bg-white p-3">
                <p className="mb-2 text-xs font-extrabold tracking-wide text-slate-700">
                  {isEn
                    ? 'Next-Day 17:00 Forecast Weather (Live Factor)'
                    : '翌日 17:00 予報天気（リアルタイム係数再計算）'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PLAN_WEATHER_OPTIONS.map((weatherKey) => {
                    const meta = WEATHER_LABELS[weatherKey];
                    const active = state.forecastWeather === weatherKey;
                    return (
                      <button
                        key={weatherKey}
                        type="button"
                        onClick={() => setForecastWeather(weatherKey)}
                        className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 px-3 py-2 text-sm font-extrabold transition ${
                          active
                            ? 'border-sky-700 bg-sky-700 text-white shadow-sm'
                            : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-1">
                          <WeatherIcon
                            weather={weatherKey}
                            className="h-4 w-4"
                          />
                          {meta[locale]}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            active ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          ×{meta.factor.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {state.forecastWeather === 'sudden_rain' && (
                  <p className="mt-2 text-xs font-bold text-rose-700">
                    {isEn
                      ? `*Applying "${WEATHER_LABELS.sudden_rain.en} (×${WEATHER_LABELS.sudden_rain.factor.toFixed(2)})"`
                      : `※現在「${WEATHER_LABELS.sudden_rain.ja}（×${WEATHER_LABELS.sudden_rain.factor.toFixed(2)}）」適用中`}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-bold text-slate-600">
                {isEn ? 'Total Recommended Qty' : '本日合計推奨製造数'}
              </p>
              <p className="text-xs text-slate-400">
                {isEn
                  ? `${state.items.length} Core Deli SKUs`
                  : 'Total Recommended Qty (10 Items)'}
              </p>
              <p className="mt-2 text-3xl font-black text-slate-950">
                {planSummary.totalRecommended}
                <span className="ml-1 text-lg font-bold text-slate-600">
                  {unitLabel}
                </span>
              </p>
              <p className="mt-1 text-xs font-semibold text-sky-800">
                {isEn ? 'Weather Factor:' : '天気係数:'}{' '}
                {WEATHER_LABELS[state.forecastWeather][locale]} (×
                {WEATHER_LABELS[state.forecastWeather].factor.toFixed(2)})
              </p>
            </div>

            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-600">
                  {isEn ? 'Confirmed QR Pre-orders' : 'QR事前予約合計'}
                </p>
                <QrCode className="h-5 w-5 text-emerald-700" />
              </div>
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'Added directly to production plan'
                  : 'Confirmed QR Pre-orders'}
              </p>
              <p className="mt-2 text-3xl font-black text-emerald-800">
                {planSummary.totalPreorders}
                <span className="ml-1 text-lg font-bold text-emerald-700">
                  {unitLabel}
                </span>
              </p>
              <p className="mt-1 text-xs font-bold text-slate-600">
                {isEn
                  ? `One-time ${planSummary.totalOneTimePreorders} pcs / Recurring ${planSummary.totalRecurringPreorders} pcs`
                  : `通常予約 ${planSummary.totalOneTimePreorders}個 ／ 定期予約 ${planSummary.totalRecurringPreorders}個`}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-bold text-slate-600">
                {isEn ? 'Target Waste Rate' : '廃棄率目標'}
              </p>
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'Veteran Benchmark vs Store Avg'
                  : 'Target Waste Rate vs Benchmark'}
              </p>
              <p className="mt-2 text-3xl font-black text-indigo-900">
                {VETERAN_WASTE_RATE_PCT.toFixed(1)}%
              </p>
              <p className="mt-1 text-xs font-bold text-slate-600">
                {isEn
                  ? `Avg Chief ${OTHERS_WASTE_RATE_PCT.toFixed(1)}% / Current Forecast Error ±${CURRENT_FORECAST_ERROR_PCT}%`
                  : `一般チーフ平均 ${OTHERS_WASTE_RATE_PCT.toFixed(1)}% ／ 現行予測誤差 ±${CURRENT_FORECAST_ERROR_PCT}%`}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-600">
                  {isEn ? 'AI Tacit Knowledge Logs' : 'AI暗黙知学習ログ件数'}
                </p>
                <Brain className="h-5 w-5 text-indigo-700" />
              </div>
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'Structured Chief Overrides'
                  : 'Tacit Knowledge Override Logs'}
              </p>
              <p className="mt-2 text-3xl font-black text-slate-950">
                {state.overrideLogs.length}
                <span className="ml-1 text-lg font-bold text-slate-600">
                  {isEn ? 'logs' : '件'}
                </span>
              </p>
              <p className="mt-1 text-xs font-semibold text-indigo-700">
                {isEn
                  ? 'Veteran intuition structured into next forecast'
                  : 'ベテラン勘を構造化し次回予測へ反映'}
              </p>
            </div>
          </div>

          {/* 2-Column Main Workspace */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Column: All 10 Deli Items */}
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-lg font-extrabold text-slate-950">
                  {isEn
                    ? '10 Core Deli SKUs (Tap to Inspect / Override)'
                    : '定番惣菜 10品目（タップで詳細・修正）'}
                </h3>
                <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-800">
                  {isEn
                    ? `${state.items.length} SKUs`
                    : `全${state.items.length}品`}
                </span>
              </div>

              <div className="space-y-2.5">
                {state.items.map((item) => {
                  const breakdown =
                    planSummary.breakdownsById.get(item.id) ??
                    calculatePlanBreakdown(item, state.forecastWeather);
                  const isSelected = item.id === selectedItem.id;
                  const itemDisplayName = isEn ? item.nameEn : item.name;
                  const itemRationale = isEn
                    ? (item.aiRationaleEn ?? item.aiRationale)
                    : item.aiRationale;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item.id)}
                      className={`min-h-[48px] w-full rounded-2xl border-2 p-4 text-left transition ${
                        isSelected
                          ? 'border-slate-950 bg-sky-50/70 ring-2 ring-slate-950/15 shadow-md'
                          : 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-800">
                              {CATEGORY_LABELS[item.category][locale]}
                            </span>
                            <span className="text-sm font-bold text-slate-600">
                              {formatYen(item.price, locale)}
                            </span>
                            {item.chiefManualDelta !== 0 && (
                              <span className="rounded-md bg-amber-200 px-2 py-0.5 text-xs font-extrabold text-amber-950">
                                {isEn ? 'Manual' : '手動'}{' '}
                                {formatSignedCount(item.chiefManualDelta, isEn)}
                              </span>
                            )}
                          </div>
                          <p className="text-lg font-extrabold text-slate-950">
                            {itemDisplayName}
                          </p>
                          {!isEn && (
                            <p className="text-xs font-medium text-slate-500">
                              {item.nameEn}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-xs font-bold text-slate-600">
                            {isEn ? 'Rec. Qty' : '推奨製造数'}
                          </p>
                          <p className="text-2xl font-black text-slate-950">
                            {breakdown.recommendedQty}
                            <span className="ml-0.5 text-sm font-bold">
                              {unitLabel}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200/80 pt-2 text-xs font-bold text-slate-700">
                        <span>
                          {isEn
                            ? `4-Wk Avg (Excl. 50%) ${breakdown.baseDemand}`
                            : `4週平均(半額除外) ${breakdown.baseDemand}`}
                        </span>
                        <span className="text-emerald-800">
                          {isEn
                            ? `QR 1-Time ${breakdown.oneTimePreorders}`
                            : `QR通常 ${breakdown.oneTimePreorders}`}
                        </span>
                        <span className="text-teal-800">
                          {isEn
                            ? `QR Recur. ${breakdown.recurringPreorders}`
                            : `QR定期 ${breakdown.recurringPreorders}`}
                        </span>
                        <span className="text-slate-400 line-through">
                          {isEn
                            ? `Ref. Yesterday ${item.yesterdaySales} pcs (Unused)`
                            : `参考・昨日 ${item.yesterdaySales}個 ※不使用`}
                        </span>
                      </div>

                      <p className="mt-1.5 line-clamp-1 text-xs text-slate-600">
                        {itemRationale}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Selected Item Detail & 1-Tap Override Panel */}
            <div className="space-y-5 lg:col-span-7">
              {/* Breakdown & Override Card */}
              <div className="space-y-5 rounded-2xl border-2 border-slate-300 bg-white p-5 shadow-sm">
                {/* Item Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                        {CATEGORY_LABELS[selectedItem.category][locale]}
                      </span>
                      <span className="text-sm font-bold text-slate-600">
                        {isEn
                          ? `Price ${formatYen(selectedItem.price, locale)} · Cost Rate ${Math.round(selectedItem.costRate * 100)}%`
                          : `売価 ${formatYen(selectedItem.price, locale)} ・ 原価率 ${Math.round(selectedItem.costRate * 100)}%`}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-2xl font-black text-slate-950">
                      {isEn ? selectedItem.nameEn : selectedItem.name}
                      {!isEn && (
                        <span className="ml-2 text-sm font-semibold text-slate-500">
                          {selectedItem.nameEn}
                        </span>
                      )}
                    </h3>
                  </div>

                  <div className="rounded-xl border-2 border-slate-950 bg-slate-950 px-5 py-3 text-right text-white">
                    <p className="text-xs font-bold text-slate-300">
                      {isEn
                        ? `Recommended Qty${draftDelta !== 0 ? ' (Preview)' : ''}`
                        : `推奨製造数${draftDelta !== 0 ? ' (修正プレビュー)' : ''}`}
                    </p>
                    <p className="text-3xl font-black">
                      {previewRecommendedQty} {unitLabel}
                    </p>
                    {draftDelta !== 0 && (
                      <p className="text-xs font-bold text-amber-300">
                        {isEn
                          ? `Confirmed ${selectedBreakdown.recommendedQty} pcs (${formatSignedCount(draftDelta, true)})`
                          : `確定値 ${selectedBreakdown.recommendedQty}個 (${formatSignedCount(draftDelta, false)})`}
                      </p>
                    )}
                  </div>
                </div>

                {/* Visual Stacked Breakdown Bar */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900">
                      {isEn
                        ? 'Recommended Qty Stacked Breakdown'
                        : '推奨製造数の算出内訳（Stacked Breakdown）'}
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-950">
                      {isEn
                        ? `Excluded 50%-Off: ${selectedItem.fourWeekHalfPriceSoldAvg} pcs (Total Avg ${selectedItem.fourWeekSameWeekdayAvgTotal} → Full-Price ${selectedBreakdown.baseDemand} pcs)`
                        : `除外した半額売切: ${selectedItem.fourWeekHalfPriceSoldAvg}個（総平均 ${selectedItem.fourWeekSameWeekdayAvgTotal}個→定価需要 ${selectedBreakdown.baseDemand}個）`}
                    </span>
                  </div>

                  {/* Proportional Stacked Bar */}
                  <div
                    className="flex h-9 w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-200"
                    aria-label={
                      isEn
                        ? 'Production quantity breakdown bar'
                        : '製造数内訳バー'
                    }
                  >
                    {barPositiveSegments.segments.map((seg) => {
                      if (seg.value <= 0) return null;
                      const widthPct =
                        (seg.value / barPositiveSegments.total) * 100;
                      return (
                        <div
                          key={seg.key}
                          style={{ width: `${widthPct}%` }}
                          title={`${seg.label}: ${seg.value}${isEn ? ' pcs' : '個'}`}
                          className={`${seg.color} flex items-center justify-center border-r border-white/40 px-1 text-xs font-extrabold text-white last:border-r-0`}
                        >
                          {widthPct >= 9 ? `${seg.value}` : ''}
                        </div>
                      );
                    })}
                  </div>

                  {/* 6 Segment Legend Cards */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                        <span className="h-3 w-3 rounded-sm bg-slate-800" />
                        <span>
                          {isEn
                            ? '4-Wk Avg (Excl. 50%)'
                            : '4週同曜日平均（半額除外）'}
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-black text-slate-950">
                        {selectedBreakdown.baseDemand}
                        {isEn ? ' pcs' : '個'}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                        <span className="h-3 w-3 rounded-sm bg-sky-600" />
                        <span>
                          {isEn ? 'Weather Adj.' : '天気補正'} (×
                          {selectedBreakdown.weatherFactor.toFixed(2)})
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-black text-sky-900">
                        {formatSignedCount(
                          selectedBreakdown.weatherDelta,
                          isEn
                        )}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                        <span className="h-3 w-3 rounded-sm bg-indigo-600" />
                        <span>
                          {isEn ? 'AI / Event Adj.' : 'AI・イベント補正'} (×
                          {selectedBreakdown.eventFactor.toFixed(2)})
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-black text-indigo-900">
                        {formatSignedCount(selectedBreakdown.eventDelta, isEn)}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                        <span className="h-3 w-3 rounded-sm bg-emerald-600" />
                        <span>
                          {isEn ? 'QR One-Time Orders' : 'QR通常予約'}
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-black text-emerald-900">
                        +{selectedBreakdown.oneTimePreorders}
                        {isEn ? ' pcs' : '個'}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                        <span className="h-3 w-3 rounded-sm bg-teal-500" />
                        <span>
                          {isEn ? 'QR Recurring Orders' : 'QR定期予約'}
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-black text-teal-900">
                        +{selectedBreakdown.recurringPreorders}
                        {isEn ? ' pcs' : '個'}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                        <span className="h-3 w-3 rounded-sm bg-amber-500" />
                        <span>
                          {isEn ? 'Chief Manual Override' : 'チーフ手動修正'}
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-black text-amber-900">
                        {formatSignedCount(previewManualDelta, isEn)}
                        {draftDelta !== 0 && (
                          <span className="ml-1 text-xs font-bold text-amber-700">
                            {isEn
                              ? `(Draft ${formatSignedCount(draftDelta, true)})`
                              : `(下書き ${formatSignedCount(draftDelta, false)})`}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 1-Tap Override & Tacit Knowledge Capture */}
                <div className="space-y-4 border-t border-slate-200 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-base font-extrabold text-slate-950">
                      {isEn
                        ? '1-Tap Quantity Override & Tacit Knowledge Capture'
                        : '1タップ数量修正＆現場暗黙知の記録'}
                    </h4>
                    {selectedItem.chiefManualDelta !== 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          adjustItemManualDelta(
                            selectedItem.id,
                            -selectedItem.chiefManualDelta
                          )
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {isEn
                          ? `Reset Confirmed Override (${formatSignedCount(selectedItem.chiefManualDelta, true)}) to 0`
                          : `確定済手動修正 (${formatSignedCount(selectedItem.chiefManualDelta, false)}) を0に戻す`}
                      </button>
                    )}
                  </div>

                  {/* Preset Delta Buttons + Quick -1 / +1 Stepper */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-700">
                        {isEn ? 'Draft Adjustment:' : '修正数（下書き）：'}
                        <span className="ml-1 text-lg font-black text-slate-950">
                          {formatSignedCount(draftDelta, isEn)}
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleNudgeDraftDelta(-1)}
                          aria-label={isEn ? 'Decrease by 1' : '1個減らす'}
                          className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNudgeDraftDelta(1)}
                          aria-label={isEn ? 'Increase by 1' : '1個増やす'}
                          className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                      {DRAFT_DELTA_PRESETS.map((preset) => {
                        const isActive = draftDelta === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handlePresetDraftDelta(preset)}
                            className={`min-h-[48px] rounded-xl border-2 px-2 py-2 text-base font-black transition ${
                              isActive
                                ? 'border-slate-950 bg-slate-950 text-white shadow-sm'
                                : preset > 0
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950 hover:bg-emerald-100'
                                  : preset < 0
                                    ? 'border-rose-300 bg-rose-50 text-rose-950 hover:bg-rose-100'
                                    : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                            }`}
                          >
                            {preset > 0 ? `+${preset}` : `${preset}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 1-Tap Reason Buttons */}
                  <div className="space-y-2">
                    <p className="text-sm font-bold text-slate-700">
                      {isEn
                        ? 'Override Reason (1-Tap Selection)'
                        : '修正理由（1タップ選択）'}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                      {OVERRIDE_REASONS.map((reason) => {
                        const active = selectedReasonId === reason.id;
                        return (
                          <button
                            key={reason.id}
                            type="button"
                            onClick={() => handleSelectReason(reason.id)}
                            className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm font-extrabold transition ${
                              active
                                ? 'border-indigo-700 bg-indigo-700 text-white shadow-sm'
                                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            <span>{isEn ? reason.labelEn : reason.label}</span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-bold ${
                                active
                                  ? 'bg-indigo-900 text-indigo-100'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {isEn ? 'Est.' : '目安'}{' '}
                              {reason.suggestedDelta > 0
                                ? `+${reason.suggestedDelta}`
                                : reason.suggestedDelta}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Free Memo Input */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="chief-override-memo"
                      className="block text-sm font-bold text-slate-700"
                    >
                      {isEn
                        ? 'Floor Memo (Optional · For AI Learning)'
                        : '現場メモ（AI学習用・任意）'}
                    </label>
                    <input
                      id="chief-override-memo"
                      type="text"
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      placeholder={
                        isEn
                          ? 'e.g., Nearby school sports day; fried chicken bento expected to surge'
                          : '例：近所の小学校で運動会。唐揚げ系が伸びそう'
                      }
                      className="min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-950 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleSubmitOverride}
                    className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-6 py-3 text-lg font-black text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>
                          {isEn
                            ? 'Updating AI Rationale...'
                            : 'AI根拠を更新中...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-5 w-5" />
                        <span>
                          {isEn
                            ? 'Confirm 1-Tap Override & Update AI Rationale'
                            : '1タップ修正を確定・AI根拠を更新'}
                        </span>
                      </>
                    )}
                  </button>

                  {submitBanner && (
                    <div className="flex items-center gap-2 rounded-xl border-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-sm font-extrabold text-emerald-950">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                      <span>{submitBanner}</span>
                    </div>
                  )}

                  {/* Live AI Rationale & Next-Forecast Box */}
                  <div className="space-y-2 rounded-xl border-2 border-indigo-200 bg-indigo-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-indigo-950">
                        <Brain className="h-5 w-5 text-indigo-700" />
                        <span>
                          {isEn
                            ? 'AI Rationale & Next-Forecast Learning Feedback'
                            : 'AI算出根拠・次回予測学習フィードバック'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-xs font-extrabold text-indigo-900">
                          {isEn
                            ? 'Next Forecast Factor:'
                            : '次回予測補正係数:'}{' '}
                          ×{selectedItem.eventFactor.toFixed(2)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${
                            isLiveAiSource(latestLogForSelectedItem?.source)
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-800 text-white'
                          }`}
                        >
                          {isLiveAiSource(latestLogForSelectedItem?.source)
                            ? 'ai& Live AI'
                            : isEn
                              ? 'Local Instant AI'
                              : 'ローカル即時AI'}
                        </span>
                      </div>
                    </div>

                    <p className="text-base font-semibold leading-relaxed text-slate-900">
                      {isEn
                        ? (selectedItem.aiRationaleEn ??
                          selectedItem.aiRationale)
                        : selectedItem.aiRationale}
                    </p>

                    {latestLogForSelectedItem && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-bold text-indigo-900">
                        {(isEn
                          ? (latestLogForSelectedItem.learnedTagEn ??
                            latestLogForSelectedItem.learnedTag)
                          : latestLogForSelectedItem.learnedTag) && (
                          <span className="rounded-md bg-indigo-200/70 px-2 py-1">
                            {isEn ? 'Learned Tag:' : '学習タグ:'}{' '}
                            {isEn
                              ? (latestLogForSelectedItem.learnedTagEn ??
                                latestLogForSelectedItem.learnedTag)
                              : latestLogForSelectedItem.learnedTag}
                          </span>
                        )}
                        <span className="rounded-md border border-indigo-200 bg-white px-2 py-1">
                          {isEn
                            ? 'Next Similar Condition Adj.:'
                            : '次回同条件学習補正:'}{' '}
                          {latestLogForSelectedItem.aiNextForecastDeltaPct >= 0
                            ? `+${latestLogForSelectedItem.aiNextForecastDeltaPct}%`
                            : `${latestLogForSelectedItem.aiNextForecastDeltaPct}%`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Chief Tacit Knowledge & AI Learning Logs */}
              <div className="space-y-3 rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-extrabold text-slate-950">
                    {isEn
                      ? 'Chief Tacit Knowledge & AI Learning Logs'
                      : 'チーフ暗黙知・AI学習ログ'}
                  </h4>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                    {isEn
                      ? `${state.overrideLogs.length} logs`
                      : `最新 ${state.overrideLogs.length}件`}
                  </span>
                </div>

                {state.overrideLogs.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm font-medium text-slate-500">
                    {isEn
                      ? 'No learning logs yet. Confirm an override above to record tacit knowledge.'
                      : 'まだ学習ログがありません。上のパネルから修正を確定すると蓄積されます。'}
                  </p>
                ) : (
                  <div className="max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                    {state.overrideLogs.map((log) => {
                      const logItemName = isEn
                        ? (log.itemNameEn ?? log.itemName)
                        : log.itemName;
                      const logReasonLabel = isEn
                        ? (log.reasonLabelEn ?? log.reasonLabel)
                        : log.reasonLabel;
                      const logMemo = isEn
                        ? (log.memoEn ?? log.memo)
                        : log.memo;
                      const logRationale = isEn
                        ? (log.aiRationaleEn ?? log.aiRationale)
                        : log.aiRationale;

                      return (
                        <div
                          key={log.id}
                          className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-slate-500">
                                {formatLogTimestamp(log.timestamp, locale)}
                              </span>
                              <span className="text-sm font-extrabold text-slate-950">
                                {logItemName}
                              </span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${
                                  log.delta > 0
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : log.delta < 0
                                      ? 'bg-rose-100 text-rose-900'
                                      : 'bg-slate-200 text-slate-800'
                                }`}
                              >
                                {formatSignedCount(log.delta, isEn)}
                              </span>
                              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-900">
                                {logReasonLabel}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-xs font-bold text-indigo-800">
                                {isEn ? 'Next' : '次回'}{' '}
                                {log.aiNextForecastDeltaPct >= 0
                                  ? `+${log.aiNextForecastDeltaPct}%`
                                  : `${log.aiNextForecastDeltaPct}%`}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-xs font-bold ${
                                  isLiveAiSource(log.source)
                                    ? 'bg-emerald-700 text-white'
                                    : 'bg-slate-700 text-white'
                                }`}
                              >
                                {isLiveAiSource(log.source)
                                  ? 'ai& Live AI'
                                  : isEn
                                    ? 'Local Instant AI'
                                    : 'ローカル即時AI'}
                              </span>
                            </div>
                          </div>

                          {logMemo && (
                            <p className="text-xs font-bold text-slate-700">
                              {isEn ? 'Memo:' : 'メモ:'} {logMemo}
                            </p>
                          )}
                          <p className="text-xs leading-relaxed text-slate-600">
                            {logRationale}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: 18:30 Markdown */
        <div className="space-y-5">
          {/* Top Control Bar */}
          <div className="space-y-4 rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Weather Comparison + Rule Pill */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5 text-base font-extrabold">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-slate-800">
                    <WeatherIcon
                      weather={state.forecastWeather}
                      className="h-5 w-5 text-sky-700"
                    />
                    {isEn ? 'Prev-Day 17:00 Forecast:' : '前日17:00予報:'}{' '}
                    {WEATHER_LABELS[state.forecastWeather][locale]}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 ${
                      isSuddenRainActive
                        ? 'border-rose-600 bg-rose-50 text-rose-950'
                        : 'border-sky-300 bg-sky-50 text-sky-950'
                    }`}
                  >
                    <WeatherIcon
                      weather={state.actualWeather1830}
                      className="h-5 w-5"
                    />
                    {isEn ? '18:30 Live Weather:' : '18:30実測天気:'}{' '}
                    {WEATHER_LABELS[state.actualWeather1830][locale]}
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-4 py-1.5 text-xs font-extrabold text-white sm:text-sm">
                  <TrendingDown className="h-4 w-4 text-amber-300" />
                  <span>
                    {isEn
                      ? 'Downward Markdown Only · 10% Step Eliminated (0% / 20% / 30% / 50%)'
                      : '下方見切りのみ・10%引は廃止（0% / 20% / 30% / 50%）'}
                  </span>
                </div>
              </div>

              {/* Action Toggles */}
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={toggleSuddenRainRecovery}
                  aria-pressed={isSuddenRainActive}
                  className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 px-5 py-3 text-base font-black transition ${
                    isSuddenRainActive
                      ? 'border-rose-700 bg-rose-700 text-white shadow-md'
                      : 'border-rose-400 bg-rose-50 text-rose-950 hover:bg-rose-100'
                  }`}
                >
                  <CloudLightning className="h-5 w-5 shrink-0" />
                  <span>
                    {isEn
                      ? `Sudden Rain Recovery${isSuddenRainActive ? ' (ACTIVE)' : ''}`
                      : `急な雨リカバリー切替${isSuddenRainActive ? '（発動中）' : ''}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsLast60Minutes(!state.isLast60Minutes)}
                  aria-pressed={state.isLast60Minutes}
                  className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 px-5 py-3 text-base font-black transition ${
                    state.isLast60Minutes
                      ? 'border-amber-600 bg-amber-500 text-slate-950 shadow-md'
                      : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Clock className="h-5 w-5 shrink-0" />
                  <span>
                    {isEn
                      ? `Final 60-Min Mode (50% Tier)${state.isLast60Minutes ? ' ON' : ' OFF'}`
                      : `閉店60分前モード (50%引解禁)${state.isLast60Minutes ? ' ON' : ' OFF'}`}
                  </span>
                </button>
              </div>
            </div>

            {/* Quick Summary Bar */}
            <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                <p className="text-xs font-bold text-slate-500">
                  {isEn ? '18:30 Total Leftover' : '18:30 残数計'}
                </p>
                <p className="text-xl font-black text-slate-950">
                  {markdownSummary.totalLeftover}
                  {isEn ? ' pcs' : '個'}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 px-3.5 py-2.5">
                <p className="text-xs font-bold text-amber-900">
                  {isEn ? 'Markdown Recommended' : '見切り推奨品目'}
                </p>
                <p className="text-xl font-black text-amber-950">
                  {isEn
                    ? `${markdownSummary.discountItemCount} / ${state.items.length} SKUs`
                    : `${markdownSummary.discountItemCount}品 / ${state.items.length}品`}
                </p>
              </div>
              <div className="rounded-xl bg-rose-50 px-3.5 py-2.5">
                <p className="text-xs font-bold text-rose-900">
                  {isEn ? 'Sudden Rain Early Triggered' : '急な雨早期発動'}
                </p>
                <p className="text-xl font-black text-rose-950">
                  {isEn
                    ? `${markdownSummary.rainTriggeredCount} SKUs`
                    : `${markdownSummary.rainTriggeredCount}品`}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 px-3.5 py-2.5">
                <p className="text-xs font-bold text-emerald-900">
                  {isEn ? 'Avoided Disposal Cost' : '廃棄処理費 回避見込'}
                </p>
                <p className="text-xl font-black text-emerald-950">
                  {formatYen(markdownSummary.totalAvoidedDisposalCost, locale)}
                </p>
              </div>
            </div>
          </div>

          {/* All 10 Items Markdown Action Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {state.items.map((item) => {
              const rec =
                markdownSummary.recsById.get(item.id) ??
                calculateMarkdownRecommendation(
                  item,
                  state.forecastWeather,
                  state.actualWeather1830,
                  state.isLast60Minutes
                );
              const sticker = getStickerStyle(rec.suggestedDiscount);
              const isApplied = item.appliedDiscount === rec.suggestedDiscount;
              const itemDisplayName = isEn ? item.nameEn : item.name;
              const recReason = isEn ? rec.reasonEn : rec.reason;

              return (
                <div
                  key={item.id}
                  className={`space-y-4 rounded-2xl border-2 bg-white p-4 shadow-sm transition sm:p-5 ${
                    rec.isWeatherRecoveryTriggered
                      ? 'border-rose-400 ring-2 ring-rose-500/15'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Item Top Row */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-800">
                          {CATEGORY_LABELS[item.category][locale]}
                        </span>
                        <span className="text-sm font-extrabold text-slate-700">
                          {isEn ? 'Full Price' : '定価'}{' '}
                          {formatYen(item.price, locale)}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          {isEn
                            ? `Cost Floor ${formatYen(rec.costFloorPrice, locale)} (${Math.round(item.costRate * 100)}% cost)`
                            : `原価下限 ${formatYen(rec.costFloorPrice, locale)} (原価率${Math.round(item.costRate * 100)}%)`}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-slate-950">
                        {itemDisplayName}
                        {!isEn && (
                          <span className="ml-2 text-xs font-semibold text-slate-500">
                            {item.nameEn}
                          </span>
                        )}
                      </h3>
                    </div>

                    {/* Sticker Label Preview */}
                    <div
                      className={`shrink-0 rounded-xl border-2 px-4 py-2 text-center shadow-sm ${sticker.container}`}
                    >
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-xs font-black ${sticker.badge}`}
                      >
                        {isEn ? 'Recommended Sticker' : '推奨シール'}
                      </span>
                      <p className="mt-1 text-lg font-black leading-tight">
                        {formatMarkdownTierLabel(rec, locale)}
                      </p>
                    </div>
                  </div>

                  {/* Leftover Stepper + Guardrail Badges */}
                  <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-extrabold text-slate-700">
                        {isEn ? '18:30 Leftover' : '18:30残数'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLeftoverQty1830(item.id, item.leftoverQty1830 - 1)
                        }
                        aria-label={
                          isEn
                            ? `Decrease ${item.nameEn} leftover by 1`
                            : `${item.name}の残数を1個減らす`
                        }
                        className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 border-slate-300 bg-white text-slate-950 hover:bg-slate-100"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <span className="min-w-[56px] text-center text-2xl font-black text-slate-950">
                        {item.leftoverQty1830}
                        <span className="ml-0.5 text-sm font-bold">
                          {unitLabel}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLeftoverQty1830(item.id, item.leftoverQty1830 + 1)
                        }
                        aria-label={
                          isEn
                            ? `Increase ${item.nameEn} leftover by 1`
                            : `${item.name}の残数を1個増やす`
                        }
                        className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 border-slate-300 bg-white text-slate-950 hover:bg-slate-100"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {/* Cost-Floor Guardrail Badge */}
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold ${
                          rec.isCostFloorClamped
                            ? 'border-amber-500 bg-amber-100 text-amber-950'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        }`}
                      >
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span>
                          {isEn
                            ? `Cost-Floor ${formatYen(rec.costFloorPrice, locale)} Protected · Margin ${
                                rec.grossProfitPerPack >= 0
                                  ? `+${formatYen(rec.grossProfitPerPack, locale)}`
                                  : formatYen(rec.grossProfitPerPack, locale)
                              }`
                            : `原価下限${formatYen(rec.costFloorPrice, locale)}保護済 / 粗利 ${
                                rec.grossProfitPerPack >= 0
                                  ? `+${formatYen(rec.grossProfitPerPack, locale)}`
                                  : formatYen(rec.grossProfitPerPack, locale)
                              }`}
                        </span>
                      </span>

                      {/* Sudden Rain Recovery Badge */}
                      {rec.isWeatherRecoveryTriggered && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500 bg-rose-100 px-2.5 py-1.5 text-xs font-extrabold text-rose-950">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" />
                          <span>
                            {isEn
                              ? `Sudden Rain Early Markdown · Avoided Disposal ${formatYen(rec.avoidedDisposalCost, locale)}`
                              : `急な雨・早期見切り発動 ・ 廃棄回避 ${formatYen(rec.avoidedDisposalCost, locale)}`}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* AI Reason + Confirm Button */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-semibold text-slate-700">
                      {recReason}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        applyMarkdownDiscount(item.id, rec.suggestedDiscount)
                      }
                      className={`flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 px-5 py-2.5 text-base font-black transition ${
                        isApplied
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-950 bg-slate-950 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 shrink-0" />
                          <span>
                            {isEn
                              ? `Confirmed (${formatMarkdownBadgeOnly(rec, locale)})`
                              : `確定済（${formatMarkdownBadgeOnly(rec, locale)}）`}
                          </span>
                        </>
                      ) : (
                        <>
                          <Tag className="h-5 w-5 shrink-0" />
                          <span>
                            {isEn ? 'Confirm Markdown' : 'この見切りを確定'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default ChiefTablet;
