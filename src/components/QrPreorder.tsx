'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  QrCode,
  Receipt,
  Repeat,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  SkipForward,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { useFreshFlow } from '@/context/FreshFlowContext';
import {
  CATEGORY_LABELS,
  WEATHER_LABELS,
  WEEKDAY_LABELS,
} from '@/data/mockData';
import { calculatePlanBreakdown, formatYen } from '@/lib/formulas';
import type { Locale } from '@/types/freshflow';

const PICKUP_WINDOWS = ['17:30〜18:30', '18:00〜19:00', '18:30〜19:30'] as const;

const RECURRING_WEEKDAYS = [
  '毎週月曜',
  '毎週火曜',
  '毎週水曜',
  '毎週木曜',
  '毎週金曜',
  '毎週土曜',
  '毎週日曜',
] as const;

const QUANTITIES = [1, 2, 3, 4, 5] as const;

function formatQty(qty: number, locale: Locale): string {
  if (locale === 'en') {
    return `${qty} ${qty === 1 ? 'pc' : 'pcs'}`;
  }
  return `${qty}個`;
}

function formatPickupWindow(win: string, locale: Locale): string {
  return locale === 'en' ? win.replace('〜', '–') : win;
}

export function QrPreorder() {
  const { state, createQrPreorder, toggleRecurringSkip } = useFreshFlow();
  const locale = state.locale;
  const isEn = locale === 'en';

  const [entryChannel, setEntryChannel] = useState<'shelf_qr' | 'receipt_qr'>(
    'shelf_qr'
  );
  const [selectedItemId, setSelectedItemId] = useState<string>(
    () => state.items[0]?.id ?? 'karaage-bento'
  );
  const [quantity, setQuantity] = useState<number>(2);
  const [pickupTime, setPickupTime] = useState<string>(PICKUP_WINDOWS[0]);
  const [isRecurring, setIsRecurring] = useState<boolean>(true);
  const [recurringWeekday, setRecurringWeekday] =
    useState<string>('毎週日曜');
  const [latestOrderId, setLatestOrderId] = useState<string | null>(null);
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);

  const selectedItem = useMemo(
    () =>
      state.items.find((item) => item.id === selectedItemId) ?? state.items[0],
    [state.items, selectedItemId]
  );

  const latestOrder = useMemo(() => {
    if (latestOrderId) {
      const found = state.preorders.find((p) => p.id === latestOrderId);
      if (found) return found;
    }
    return state.preorders[0] ?? null;
  }, [state.preorders, latestOrderId]);

  const planSummary = useMemo(() => {
    return state.items.map((item) => ({
      item,
      breakdown: calculatePlanBreakdown(item, state.forecastWeather),
    }));
  }, [state.items, state.forecastWeather]);

  const totals = useMemo(() => {
    return planSummary.reduce(
      (acc, entry) => {
        acc.oneTime += entry.item.oneTimePreorders;
        acc.recurring += entry.item.recurringPreorders;
        acc.recommended += entry.breakdown.recommendedQty;
        return acc;
      },
      { oneTime: 0, recurring: 0, recommended: 0 }
    );
  }, [planSummary]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const created = createQrPreorder({
      itemId: selectedItem.id,
      quantity,
      pickupTime,
      isRecurring,
      recurringWeekday: isRecurring ? recurringWeekday : undefined,
      entryChannel,
    });

    if (created) {
      setLatestOrderId(created.id);
      setJustSubmittedId(created.id);
    }
  };

  const estimatedTotalPrice = (selectedItem?.price ?? 0) * quantity;

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <QrCode className="h-3.5 w-3.5" />
              {isEn
                ? 'Customer QR Pre-Order × Live Production Plan Sync'
                : '顧客スマホQR予約 × 製造計画リアルタイム連動デモ'}
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              {isEn
                ? 'Full-Price Hold & Weekly Recurring Pre-Orders — Zero Stockouts, Zero Markdown Waiting'
                : '売切れ・見切り待ちをなくす「定価お取り置き」＆「毎週定期予約」'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isEn
                ? "Orders scanned from empty-shelf QR or post-checkout receipt QR immediately update the Chief Tablet's recommended production quantities."
                : '夕方の品切れ棚底QRやレシートQRから予約が入ると、即座にチーフタブレットの推奨製造数へ反映されます。'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
              {isEn ? 'One-Time' : '通常予約 計'}{' '}
              <strong className="text-slate-900">
                {formatQty(totals.oneTime, locale)}
              </strong>
            </span>
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
              {isEn ? 'Recurring' : '定期予約 計'}{' '}
              <strong className="text-emerald-950">
                {formatQty(totals.recurring, locale)}
              </strong>
            </span>
            <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800">
              {isEn ? 'Recommended Total' : '推奨製造計'}{' '}
              <strong className="text-blue-950">
                {formatQty(totals.recommended, locale)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Live Demo */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column — Customer Mobile Screen */}
        <section className="lg:col-span-5">
          <div className="rounded-[2rem] border-4 border-slate-800 bg-slate-900 p-3 shadow-xl">
            {/* Phone Notch Bar */}
            <div className="mb-2 flex items-center justify-between px-3 pt-1 text-[11px] font-medium text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                {isEn
                  ? 'Customer Mobile (QR Pre-Order)'
                  : 'お客様スマホ画面 (QR事前予約)'}
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300">
                {isEn ? 'Super Yamabuki Official' : 'スーパーやまぶき 公式'}
              </span>
            </div>

            <div className="space-y-4 rounded-[1.5rem] bg-white p-4 text-slate-900">
              {/* Entry Channel Switcher */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-500">
                  {isEn ? 'Select QR Scan Entry Channel' : 'QRスキャン導線を選択'}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setEntryChannel('shelf_qr')}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      entryChannel === 'shelf_qr'
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <QrCode className="h-4 w-4 shrink-0" />
                    <span>
                      {isEn
                        ? 'Sold-Out Shelf QR (Empty Shelf)'
                        : '売切れ棚底QR (夕方の品切れ棚から)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryChannel('receipt_qr')}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      entryChannel === 'receipt_qr'
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Receipt className="h-4 w-4 shrink-0" />
                    <span>
                      {isEn
                        ? 'Receipt QR (Post-Checkout)'
                        : 'レシートQR (お会計後)'}
                    </span>
                  </button>
                </div>
                <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                  {entryChannel === 'shelf_qr'
                    ? isEn
                      ? 'Found an empty shelf in the evening? Scan the shelf-bottom QR on the spot to guarantee a full-price hold.'
                      : '「夕方に棚が空だった…」その場で棚底のQRを読み取り、確実なお取り置きを予約できます。'
                    : isEn
                      ? 'Scan the QR code on your receipt after checkout to pre-order deli items for your next visit or every week.'
                      : 'お会計後のレシートQRから、次回分・毎週分の惣菜をまとめて事前予約できます。'}
                </p>
              </div>

              {/* Policy Banner */}
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  {isEn
                    ? '14:00 Cutoff · Full Price · Guaranteed Hold (No Markdown Waiting)'
                    : '当日14:00締切・定価販売・お取り置き保証（見切り待ち不要）'}
                </span>
              </div>

              {/* Order Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Item Selector (all 10 items) */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      {isEn
                        ? `1. Select Deli Item (All ${state.items.length} SKUs · Full Price)`
                        : `1. 惣菜を選ぶ（全${state.items.length}品・定価）`}
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {isEn ? '1-Tap Select' : '1タップ選択'}
                    </span>
                  </div>
                  <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {state.items.map((item) => {
                      const isSelected = item.id === selectedItem?.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedItemId(item.id)}
                          className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="truncate text-xs font-bold text-slate-900">
                              {isEn ? item.nameEn : item.name}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {CATEGORY_LABELS[item.category][locale]}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 text-xs font-extrabold ${
                              isSelected ? 'text-emerald-700' : 'text-slate-700'
                            }`}
                          >
                            {formatYen(item.price, locale)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity Selector (1-5) */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    {isEn ? '2. Select Quantity' : '2. 数量を選択'}
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {QUANTITIES.map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setQuantity(qty)}
                        className={`min-h-[44px] rounded-xl border text-sm font-bold transition ${
                          quantity === qty
                            ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {formatQty(qty, locale)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pickup Time Window */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                    {isEn ? '3. Pickup Window' : '3. お受け取り時間帯'}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PICKUP_WINDOWS.map((win) => (
                      <button
                        key={win}
                        type="button"
                        onClick={() => setPickupTime(win)}
                        className={`min-h-[44px] rounded-xl border px-1.5 py-2 text-[11px] font-bold transition ${
                          pickupTime === win
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {formatPickupWindow(win, locale)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recurring Toggle + Weekday Selector */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isRecurring}
                    onClick={() => setIsRecurring((prev) => !prev)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-start gap-2">
                      <Repeat className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <div>
                        <div className="text-xs font-extrabold text-emerald-950">
                          {isEn
                            ? 'Free Weekly Recurring Order (1-Tap Skip Anytime)'
                            : '無料の毎週定期予約にする（いつでも1タップスキップ可）'}
                        </div>
                        <div className="text-[11px] text-emerald-700">
                          {isEn
                            ? 'Guarantees your favorite deli items and stabilizes store waste reduction'
                            : '定番惣菜の確実なお取り置き＆店舗ロスの安定削減に貢献'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                        isRecurring ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          isRecurring ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </span>
                  </button>

                  {isRecurring && (
                    <div className="mt-3 border-t border-emerald-200/80 pt-3">
                      <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-emerald-900">
                        <Calendar className="h-3.5 w-3.5" />
                        {isEn ? 'Select Recurring Weekday' : 'お届け曜日を選択'}
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {RECURRING_WEEKDAYS.map((day) => (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setRecurringWeekday(day)}
                            className={`min-h-[38px] rounded-lg border px-1.5 text-[11px] font-bold transition ${
                              recurringWeekday === day
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100'
                            }`}
                          >
                            {WEEKDAY_LABELS[day]?.[locale] ?? day}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Price Preview & Submit */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-medium text-slate-600">
                      {isEn
                        ? 'Estimated Total (Full Price)'
                        : 'お支払い予定額（定価）'}
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {formatYen(estimatedTotalPrice, locale)}
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-700 active:scale-[0.99]"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {isEn ? 'Confirm Pre-Order' : 'この内容で予約を確定する'}
                  </button>
                </div>
              </form>

              {/* Pickup Number Card */}
              {latestOrder && (
                <div
                  className={`rounded-2xl border-2 p-4 transition ${
                    justSubmittedId === latestOrder.id
                      ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-md'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {isEn ? 'Pickup Ticket' : 'お取り置きチケット'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isEn
                        ? 'Synced Live to Chief Tablet'
                        : 'チーフタブレットの製造計画へ即時反映済み'}
                    </span>
                  </div>

                  <div className="mt-3 flex items-end justify-between border-b border-dashed border-slate-300 pb-3">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {isEn ? 'Pickup Code' : '受取番号'}
                      </div>
                      <div className="font-mono text-3xl font-black tracking-tight text-slate-900">
                        {latestOrder.pickupCode}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-slate-900">
                        {isEn
                          ? (latestOrder.itemNameEn ?? latestOrder.itemName)
                          : latestOrder.itemName}{' '}
                        × {formatQty(latestOrder.quantity, locale)}
                      </div>
                      <div className="text-xs font-extrabold text-emerald-700">
                        {isEn ? 'Full Price Total' : '定価合計'}{' '}
                        {formatYen(latestOrder.totalPrice, locale)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white/80 px-2.5 py-1.5">
                      <span className="block text-[10px] text-slate-500">
                        {isEn ? 'Pickup Window' : 'お受け取り時間'}
                      </span>
                      <span className="font-bold text-slate-800">
                        {formatPickupWindow(latestOrder.pickupTime, locale)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white/80 px-2.5 py-1.5">
                      <span className="block text-[10px] text-slate-500">
                        {isEn ? 'Order Type' : '予約タイプ'}
                      </span>
                      <span className="font-bold text-slate-800">
                        {latestOrder.isRecurring
                          ? (() => {
                              const weekdayLabel =
                                WEEKDAY_LABELS[latestOrder.recurringWeekday]?.[
                                  locale
                                ] ?? latestOrder.recurringWeekday;
                              if (latestOrder.skippedThisWeek) {
                                return isEn
                                  ? `${weekdayLabel} (Skipped This Week)`
                                  : `${weekdayLabel}（今週スキップ中）`;
                              }
                              return isEn
                                ? `Recurring (${weekdayLabel})`
                                : `定期（${weekdayLabel}）`;
                            })()
                          : isEn
                            ? 'One-Time Order'
                            : '今回のみ（通常予約）'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right Column — Live Production Plan Sync & Recurring Management */}
        <section className="space-y-6 lg:col-span-7">
          {/* Live Production Plan Connection */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Tablet className="h-4 w-4 text-blue-600" />
                  {isEn
                    ? 'Chief Tablet Production Plan — Live Sync'
                    : 'チーフタブレット 製造計画リアルタイム連動'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isEn
                    ? `Weather forecast (${WEATHER_LABELS[state.forecastWeather].en}) × 4-wk same-weekday avg (excl. half-price) + live one-time & recurring QR pre-orders.`
                    : `天気予報（${WEATHER_LABELS[state.forecastWeather].ja}）× 4週同曜日平均（半額除外）に、QR通常予約・定期予約が即座に加算されます。`}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                Live Sync
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                    <th className="rounded-tl-lg px-3 py-2.5">
                      {isEn ? 'Item' : '商品名'}
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      {isEn ? 'Full Price' : '定価'}
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      {isEn ? 'One-Time' : '通常予約'}
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      {isEn ? 'Recurring' : '定期予約'}
                    </th>
                    <th className="rounded-tr-lg px-3 py-2.5 text-right">
                      {isEn ? 'Recommended Qty' : '推奨製造数'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {planSummary.map(({ item, breakdown }) => {
                    const isHighlighted = item.id === selectedItem?.id;
                    return (
                      <tr
                        key={item.id}
                        className={
                          isHighlighted
                            ? 'bg-emerald-50/60 font-medium'
                            : 'hover:bg-slate-50/80'
                        }
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">
                              {isEn ? item.nameEn : item.name}
                            </span>
                            {isHighlighted && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                {isEn ? 'Selected' : '選択中'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-600">
                          {formatYen(item.price, locale)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <span
                            className={`inline-flex min-w-[2.5rem] justify-center rounded-md px-2 py-0.5 font-bold ${
                              item.oneTimePreorders > 0
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {formatQty(item.oneTimePreorders, locale)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <span
                            className={`inline-flex min-w-[2.5rem] justify-center rounded-md px-2 py-0.5 font-bold ${
                              item.recurringPreorders > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {formatQty(item.recurringPreorders, locale)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <span className="inline-flex min-w-[3.25rem] justify-end font-mono text-sm font-extrabold text-slate-900">
                            {formatQty(breakdown.recommendedQty, locale)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Reservations & 1-tap Skip Management */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Repeat className="h-4 w-4 text-emerald-600" />
                  {isEn
                    ? 'Active Reservations & 1-Tap Weekly Skip'
                    : '予約一覧・毎週定期 1タップスキップ管理'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isEn
                    ? 'Tapping "Skip This Week" on a recurring order immediately deducts it from the live production plan.'
                    : '定期予約を「今週だけスキップ」すると、製造計画の定期予約数と推奨製造数が即座に減算されます。'}
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                {isEn
                  ? `${state.preorders.length} Total`
                  : `全${state.preorders.length}件`}
              </span>
            </div>

            {state.preorders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                {isEn
                  ? 'No QR pre-orders yet. Create one using the mobile simulator on the left.'
                  : '現在QR予約はありません。左側のスマホ画面から予約を作成してください。'}
              </div>
            ) : (
              <div className="space-y-3">
                {state.preorders.map((record) => {
                  const isSkipped = record.isRecurring && record.skippedThisWeek;
                  return (
                    <div
                      key={record.id}
                      className={`flex flex-col gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                        isSkipped
                          ? 'border-slate-200 bg-slate-50/70 opacity-75'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-extrabold text-white">
                            {record.pickupCode}
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {isEn
                              ? (record.itemNameEn ?? record.itemName)
                              : record.itemName}{' '}
                            × {formatQty(record.quantity, locale)}
                          </span>
                          <span className="text-xs font-bold text-slate-700">
                            ({formatYen(record.totalPrice, locale)})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                            <Clock className="h-3 w-3" />
                            {formatPickupWindow(record.pickupTime, locale)}
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                              record.entryChannel === 'shelf_qr'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-blue-50 text-blue-800'
                            }`}
                          >
                            {record.entryChannel === 'shelf_qr' ? (
                              <>
                                <QrCode className="h-3 w-3" />
                                {isEn ? 'Sold-Out Shelf QR' : '売切れ棚底QR'}
                              </>
                            ) : (
                              <>
                                <Receipt className="h-3 w-3" />
                                {isEn ? 'Receipt QR' : 'レシートQR'}
                              </>
                            )}
                          </span>

                          {record.isRecurring ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                                isSkipped
                                  ? 'bg-slate-200 text-slate-600 line-through'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              <Repeat className="h-3 w-3" />
                              {WEEKDAY_LABELS[record.recurringWeekday]?.[
                                locale
                              ] ?? record.recurringWeekday}
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                              {isEn ? 'One-Time Order' : '通常単発予約'}
                            </span>
                          )}

                          {isSkipped && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800">
                              {isEn ? 'Skipped This Week' : '今週スキップ中'}
                            </span>
                          )}
                        </div>
                      </div>

                      {record.isRecurring && (
                        <button
                          type="button"
                          onClick={() => toggleRecurringSkip(record.id)}
                          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                            isSkipped
                              ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          {isSkipped ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" />
                              {isEn ? 'Undo Skip' : 'スキップ解除'}
                            </>
                          ) : (
                            <>
                              <SkipForward className="h-3.5 w-3.5" />
                              {isEn ? 'Skip This Week' : '今週だけスキップ'}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default QrPreorder;
