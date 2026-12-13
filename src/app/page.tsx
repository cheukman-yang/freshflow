'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  CloudSun,
  HelpCircle,
  QrCode,
  RotateCcw,
  Sparkles,
  Sun,
  Tablet,
  TrendingUp,
  X,
} from 'lucide-react';
import ChiefTablet from '@/components/ChiefTablet';
import CfoSimulator from '@/components/CfoSimulator';
import QrPreorder from '@/components/QrPreorder';
import { useFreshFlow } from '@/context/FreshFlowContext';
import { WEATHER_LABELS } from '@/data/mockData';

type ActiveTab = 'chief' | 'cfo' | 'qr';

const TABS: Array<{
  id: ActiveTab;
  labelJa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'chief',
    labelJa: 'チーフタブレット (現場)',
    labelEn: 'Chief Tablet (Floor)',
    icon: Tablet,
  },
  {
    id: 'cfo',
    labelJa: 'CFO・急な雨シミュレーター',
    labelEn: 'CFO & Sudden Rain Simulator',
    icon: TrendingUp,
  },
  {
    id: 'qr',
    labelJa: 'お客様QR事前予約',
    labelEn: 'Customer QR Pre-order',
    icon: QrCode,
  },
];

const JUDGE_QA_CARDS = [
  {
    badgeJa: '① 標準分析との違い',
    badgeEn: '1. Beyond Standard Analytics',
    titleJa: '半額売切の除外 × 原価下限ガード',
    titleEn: 'Half-Price Exclusion × Cost-Floor Guardrail',
    bodyJa:
      '「4週同曜日平均」から半額売切数を除外した真の定価需要を算出し、10%刻み廃止と原価下限ガードで粗利を守ります。',
    bodyEn:
      'Strips half-price sell-outs from the 4-week same-weekday average to find true full-price demand, eliminates 10% markdown steps, and enforces a 52% cost-floor guardrail to protect gross margin.',
  },
  {
    badgeJa: '② 天気予報外れリカバリー',
    badgeEn: '2. Forecast-Miss Weather Recovery',
    titleJa: '18:30急変検知で廃棄前に前倒し消化',
    titleEn: '18:30 Sudden-Rain Early Clearance',
    bodyJa:
      '前日予報（晴れ）と18:30実績（急な雨）の乖離を検知し、廃棄コスト95円/kgが出る前に20〜30%引を即時推奨します。',
    bodyEn:
      'Detects divergence between the next-day forecast (Sunny) and 18:30 actual weather (Sudden Rain), triggering early 20–30% markdowns before ¥95/kg disposal costs hit.',
  },
  {
    badgeJa: '③ 前日実績データの誤用防止',
    badgeEn: '3. Preventing Yesterday-Bias Errors',
    titleJa: '前日ブレに引っ張られない基準設計',
    titleEn: 'Baseline Anchored Against Daily Noise',
    bodyJa:
      '前日の雨や特売による異常値（前日実績）を直接使わず、4週同曜日平均＋天気係数＋イベント係数で安定予測します。',
    bodyEn:
      "Avoids overreacting to yesterday's one-off rain or promo spikes by anchoring plans on the 4-week same-weekday average × weather factor × event factor.",
  },
  {
    badgeJa: '④ なぜAIか',
    badgeEn: '4. Why AI',
    titleJa: 'ベテラン暗黙知の構造化と横展開',
    titleEn: 'Structuring Veteran Tacit Knowledge',
    bodyJa:
      'チーフの手動調整理由（地域行事・競合特売など）をAIが学習タグと次回予測補正係数に変換し、85店舗へ再現可能にします。',
    bodyEn:
      'Converts chief override reasons (local events, competitor flyers) into structured learning tags and next-forecast adjustment factors, scaling veteran intuition across all 85 stores.',
  },
] as const;

export default function Home() {
  const { state, setLocale, resetDemoData } = useFreshFlow();
  const locale = state.locale;
  const isEn = locale === 'en';

  const [activeTab, setActiveTab] = useState<ActiveTab>('chief');
  const [isJudgeModalOpen, setIsJudgeModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isJudgeModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsJudgeModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isJudgeModalOpen]);

  const totalPreorders = useMemo(
    () =>
      state.items.reduce(
        (sum, item) => sum + item.oneTimePreorders + item.recurringPreorders,
        0
      ),
    [state.items]
  );

  const isSuddenRain = state.actualWeather1830 === 'sudden_rain';
  const forecastLabel = WEATHER_LABELS[state.forecastWeather][locale];
  const actualLabel = WEATHER_LABELS[state.actualWeather1830][locale];

  const weatherBadgeText = isSuddenRain
    ? isEn
      ? 'Today 18:30: Sudden Rain Recovery'
      : '本日18:30: 急な雨リカバリー中'
    : isEn
      ? `Next-Day Forecast: ${forecastLabel} / Today 18:30: ${actualLabel}`
      : `翌日予報:${forecastLabel} / 本日18:30:${actualLabel}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#0f172a]">
      {/* Sticky Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6">
          {/* Top Row: Brand, Status Pills, Judge Notes, Language Toggle, Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-black tracking-tight text-slate-900">
                    FreshFlow
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    {isEn ? 'Super Yamabuki Deli AI' : 'スーパーやまぶき 惣菜AI最適化'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {isEn
                    ? '4-Wk Same-Weekday Avg · Weather Recovery · Tacit Knowledge · QR Pre-Order'
                    : '4週同曜日平均・天気リカバリー・暗黙知学習・QR事前予約 統合プロトタイプ'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Weather Status Pill */}
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                  isSuddenRain
                    ? 'animate-pulse border-red-400 bg-gradient-to-r from-amber-100 to-red-100 text-red-900 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {isSuddenRain ? (
                  <CloudRain className="h-3.5 w-3.5 text-red-600" />
                ) : state.actualWeather1830 === 'sunny' ? (
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                ) : (
                  <CloudSun className="h-3.5 w-3.5 text-sky-600" />
                )}
                <span>{weatherBadgeText}</span>
              </div>

              {/* Total QR Preorders Pill */}
              <button
                type="button"
                onClick={() => setActiveTab('qr')}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                <QrCode className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  {isEn
                    ? `QR Orders: ${totalPreorders}`
                    : `QR予約 計 ${totalPreorders}個`}
                </span>
              </button>

              {/* Judge Notes Modal Trigger */}
              <button
                type="button"
                onClick={() => setIsJudgeModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100 active:scale-[0.98]"
              >
                <HelpCircle className="h-3.5 w-3.5 text-indigo-600" />
                <span>{isEn ? 'Judge Notes' : '審査員向け設計解説'}</span>
              </button>

              {/* Prominent Segmented 日本語 / EN Toggle */}
              <div
                role="group"
                aria-label={isEn ? 'Language switcher' : '表示言語切替'}
                className="inline-flex items-center rounded-xl border border-slate-300 bg-slate-100 p-0.5 text-xs font-extrabold shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setLocale('ja')}
                  aria-pressed={locale === 'ja'}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    locale === 'ja'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  日本語
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  aria-pressed={locale === 'en'}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    locale === 'en'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Reset Demo Data */}
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                <span>{isEn ? 'Reset Demo Data' : 'デモデータをリセット'}</span>
              </button>
            </div>
          </div>

          {/* View Switcher Tabs */}
          <nav
            aria-label={isEn ? 'Main view switcher' : 'メインビュー切り替え'}
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  />
                  <span>{isEn ? tab.labelEn : tab.labelJa}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Active View Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'chief' && <ChiefTablet />}
        {activeTab === 'cfo' && <CfoSimulator />}
        {activeTab === 'qr' && <QrPreorder />}
      </main>

      {/* Judge Notes Modal Dialog */}
      {isJudgeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setIsJudgeModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="judge-notes-modal-title"
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                  <HelpCircle className="h-3.5 w-3.5" />
                  {isEn
                    ? 'Super Yamabuki 85-Store Rollout Architecture'
                    : 'スーパーやまぶき 85店舗展開モデル'}
                </div>
                <h2
                  id="judge-notes-modal-title"
                  className="mt-2 text-lg font-extrabold text-slate-900"
                >
                  {isEn
                    ? 'Judge Notes: 4 Structural Design Pillars (FreshFlow)'
                    : '審査観点 4つの問いへの構造的アプローチ（FreshFlow 統合設計）'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsJudgeModalOpen(false)}
                aria-label={isEn ? 'Close dialog' : '閉じる'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {JUDGE_QA_CARDS.map((card) => (
                <div
                  key={card.badgeJa}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                >
                  <div className="text-xs font-extrabold text-emerald-700">
                    {isEn ? card.badgeEn : card.badgeJa}
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-slate-900">
                    {isEn ? card.titleEn : card.titleJa}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {isEn ? card.bodyEn : card.bodyJa}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setIsJudgeModalOpen(false)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                {isEn ? 'Close' : '閉じる'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
