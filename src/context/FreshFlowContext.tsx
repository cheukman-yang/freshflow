'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  INITIAL_ITEMS,
  OVERRIDE_REASONS,
  createInitialState,
} from '@/data/mockData';
import { calculatePlanBreakdown } from '@/lib/formulas';
import type {
  AiSource,
  AllowedDiscount,
  CfoSliderParams,
  FreshFlowState,
  Locale,
  OverrideLog,
  OverrideReasonId,
  QrPreorderRecord,
  WeatherCondition,
} from '@/types/freshflow';

const STORAGE_KEY = 'freshflow_prototype_v1';

export interface SubmitChiefOverrideInput {
  itemId: string;
  delta: number;
  reasonId?: OverrideReasonId;
  reasonLabel: string;
  reasonLabelEn?: string;
  memo: string;
}

export interface CreateQrPreorderInput {
  itemId: string;
  quantity: number;
  pickupTime: string;
  isRecurring: boolean;
  recurringWeekday?: string;
  entryChannel?: 'shelf_qr' | 'receipt_qr';
}

export interface FreshFlowContextValue {
  state: FreshFlowState;
  isHydrated: boolean;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setForecastWeather: (weather: WeatherCondition) => void;
  setActualWeather1830: (weather: WeatherCondition) => void;
  toggleSuddenRainRecovery: () => void;
  setIsLast60Minutes: (value: boolean) => void;
  adjustItemManualDelta: (itemId: string, deltaChange: number) => void;
  submitChiefOverride: (
    input: SubmitChiefOverrideInput
  ) => Promise<OverrideLog | null>;
  setLeftoverQty1830: (itemId: string, qty: number) => void;
  applyMarkdownDiscount: (
    itemId: string,
    discount: AllowedDiscount | null
  ) => void;
  createQrPreorder: (input: CreateQrPreorderInput) => QrPreorderRecord | null;
  toggleRecurringSkip: (preorderId: string) => void;
  updateCfoParams: (partial: Partial<CfoSliderParams>) => void;
  resetDemoData: () => void;
}

const FreshFlowContext = createContext<FreshFlowContextValue | null>(null);

const INITIAL_ITEM_BY_ID = new Map(INITIAL_ITEMS.map((item) => [item.id, item]));

function isValidPersistedState(raw: unknown): raw is FreshFlowState {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<FreshFlowState>;
  return (
    Array.isArray(candidate.items) &&
    candidate.items.length > 0 &&
    Array.isArray(candidate.overrideLogs) &&
    Array.isArray(candidate.preorders) &&
    typeof candidate.forecastWeather === 'string' &&
    typeof candidate.actualWeather1830 === 'string' &&
    typeof candidate.isLast60Minutes === 'boolean' &&
    Boolean(candidate.cfoParams)
  );
}

function hydrateStoredState(parsed: FreshFlowState): FreshFlowState {
  const locale: Locale = parsed.locale === 'en' ? 'en' : 'ja';
  const items = parsed.items.map((item) => {
    const seed = INITIAL_ITEM_BY_ID.get(item.id);
    return {
      ...item,
      aiRationaleEn: item.aiRationaleEn ?? seed?.aiRationaleEn,
    };
  });
  const preorders = parsed.preorders.map((preorder) => {
    const seed = INITIAL_ITEM_BY_ID.get(preorder.itemId);
    return {
      ...preorder,
      itemNameEn: preorder.itemNameEn ?? seed?.nameEn,
    };
  });
  return {
    ...parsed,
    locale,
    items,
    preorders,
  };
}

function nextPickupCode(preorders: QrPreorderRecord[]): string {
  const maxNum = preorders.reduce((max, record) => {
    const match = /^YB-(\d+)$/.exec(record.pickupCode);
    if (!match) return max;
    const parsed = Number.parseInt(match[1], 10);
    return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
  }, 100);
  return `YB-${maxNum + 1}`;
}

export function FreshFlowProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<FreshFlowState>(() => createInitialState());
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as unknown;
          if (isValidPersistedState(parsed)) {
            setState(hydrateStoredState(parsed));
          }
        }
      } catch {
        // Ignore malformed localStorage and keep initial state
      } finally {
        if (!cancelled) {
          setIsHydrated(true);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state, isHydrated]);

  const setLocale = useCallback((locale: Locale) => {
    setState((prev) => ({
      ...prev,
      locale,
    }));
  }, []);

  const toggleLocale = useCallback(() => {
    setState((prev) => ({
      ...prev,
      locale: prev.locale === 'ja' ? 'en' : 'ja',
    }));
  }, []);

  const setForecastWeather = useCallback((weather: WeatherCondition) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      forecastWeather: weather,
      lastUpdatedAt: now,
    }));
  }, []);

  const setActualWeather1830 = useCallback((weather: WeatherCondition) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      actualWeather1830: weather,
      lastUpdatedAt: now,
    }));
  }, []);

  const toggleSuddenRainRecovery = useCallback(() => {
    const now = new Date().toISOString();
    setState((prev) => {
      const activating = prev.actualWeather1830 !== 'sudden_rain';
      return {
        ...prev,
        forecastWeather: activating ? 'sunny' : prev.forecastWeather,
        actualWeather1830: activating
          ? 'sudden_rain'
          : prev.forecastWeather === 'sudden_rain'
            ? 'sunny'
            : prev.forecastWeather,
        lastUpdatedAt: now,
      };
    });
  }, []);

  const setIsLast60Minutes = useCallback((value: boolean) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      isLast60Minutes: value,
      lastUpdatedAt: now,
    }));
  }, []);

  const adjustItemManualDelta = useCallback(
    (itemId: string, deltaChange: number) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) return item;
          const breakdown = calculatePlanBreakdown(item, prev.forecastWeather);
          const minAllowedDelta = -breakdown.coreFormulaQty;
          const nextDelta = Math.max(
            minAllowedDelta,
            item.chiefManualDelta + deltaChange
          );
          return {
            ...item,
            chiefManualDelta: nextDelta,
          };
        }),
        lastUpdatedAt: now,
      }));
    },
    []
  );

  const submitChiefOverride = useCallback(
    async (input: SubmitChiefOverrideInput): Promise<OverrideLog | null> => {
      const targetItem = state.items.find((item) => item.id === input.itemId);
      if (!targetItem) return null;

      const breakdown = calculatePlanBreakdown(
        targetItem,
        state.forecastWeather
      );
      const matchedReason = OVERRIDE_REASONS.find(
        (r) => r.id === input.reasonId
      );
      const reasonLabelJa = matchedReason?.label ?? input.reasonLabel;
      const reasonLabelEn =
        input.reasonLabelEn ?? matchedReason?.labelEn ?? input.reasonLabel;

      const sign = input.delta > 0 ? `+${input.delta}` : `${input.delta}`;
      let aiRationaleJa = `${targetItem.name}の4週同曜日平均（半額除外 ${targetItem.fourWeekSameWeekdayAvgExclHalfPrice}個）に対し、チーフ知見「${reasonLabelJa}」（${sign}個）を学習反映しました。`;
      let aiRationaleEn = `Against ${targetItem.nameEn}'s 4-wk avg (${targetItem.fourWeekSameWeekdayAvgExclHalfPrice} full-price), learned chief override "${reasonLabelEn}" (${sign} pcs).`;
      let aiNextForecastDeltaPct = input.delta >= 0 ? 4 : -4;
      let learnedTagJa = reasonLabelJa;
      let learnedTagEn = reasonLabelEn;
      let source: AiSource = 'fallback';

      try {
        const res = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemName: targetItem.name,
            itemNameEn: targetItem.nameEn,
            baseAvg: targetItem.fourWeekSameWeekdayAvgExclHalfPrice,
            currentRecommended: breakdown.recommendedQty,
            delta: input.delta,
            reasonLabel: reasonLabelJa,
            reasonLabelEn,
            memo: input.memo,
            forecastWeather: state.forecastWeather,
            actualWeather1830: state.actualWeather1830,
            locale: state.locale,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            rationale?: string;
            rationaleJa?: string;
            rationaleEn?: string;
            nextEventFactorDeltaPct?: number;
            learnedTag?: string;
            learnedTagJa?: string;
            learnedTagEn?: string;
            source?: AiSource;
          };
          if (typeof data.rationaleJa === 'string' && data.rationaleJa.trim()) {
            aiRationaleJa = data.rationaleJa.trim();
          } else if (
            state.locale === 'ja' &&
            typeof data.rationale === 'string' &&
            data.rationale.trim()
          ) {
            aiRationaleJa = data.rationale.trim();
          }

          if (typeof data.rationaleEn === 'string' && data.rationaleEn.trim()) {
            aiRationaleEn = data.rationaleEn.trim();
          } else if (
            state.locale === 'en' &&
            typeof data.rationale === 'string' &&
            data.rationale.trim()
          ) {
            aiRationaleEn = data.rationale.trim();
          }

          if (typeof data.nextEventFactorDeltaPct === 'number') {
            aiNextForecastDeltaPct = data.nextEventFactorDeltaPct;
          }
          if (
            typeof data.learnedTagJa === 'string' &&
            data.learnedTagJa.trim()
          ) {
            learnedTagJa = data.learnedTagJa.trim();
          } else if (
            state.locale === 'ja' &&
            typeof data.learnedTag === 'string' &&
            data.learnedTag.trim()
          ) {
            learnedTagJa = data.learnedTag.trim();
          }

          if (
            typeof data.learnedTagEn === 'string' &&
            data.learnedTagEn.trim()
          ) {
            learnedTagEn = data.learnedTagEn.trim();
          } else if (
            state.locale === 'en' &&
            typeof data.learnedTag === 'string' &&
            data.learnedTag.trim()
          ) {
            learnedTagEn = data.learnedTag.trim();
          }

          if (
            data.source === 'ai& Live AI' ||
            data.source === 'aiand' ||
            data.source === 'fallback'
          ) {
            source = data.source;
          }
        }
      } catch {
        // Keep local fallback values if /api/ai request fails
      }

      const now = new Date().toISOString();
      const newLog: OverrideLog = {
        id: `override-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        itemId: targetItem.id,
        itemName: targetItem.name,
        itemNameEn: targetItem.nameEn,
        timestamp: now,
        delta: input.delta,
        reasonId: input.reasonId,
        reasonLabel: reasonLabelJa,
        reasonLabelEn,
        memo: input.memo,
        memoEn: input.memo,
        aiRationale: aiRationaleJa,
        aiRationaleEn,
        aiNextForecastDeltaPct,
        learnedTag: learnedTagJa,
        learnedTagEn,
        locale: state.locale,
        source,
      };

      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== input.itemId) return item;
          const itemBreakdown = calculatePlanBreakdown(
            item,
            prev.forecastWeather
          );
          const minAllowedDelta = -itemBreakdown.coreFormulaQty;
          return {
            ...item,
            chiefManualDelta: Math.max(
              minAllowedDelta,
              item.chiefManualDelta + input.delta
            ),
            aiRationale: aiRationaleJa,
            aiRationaleEn,
            lastOverrideReason: reasonLabelJa,
            lastOverrideMemo: input.memo,
          };
        }),
        overrideLogs: [newLog, ...prev.overrideLogs],
        lastUpdatedAt: now,
      }));

      return newLog;
    },
    [state.items, state.forecastWeather, state.actualWeather1830, state.locale]
  );

  const setLeftoverQty1830 = useCallback((itemId: string, qty: number) => {
    const safeQty = Math.max(0, Math.round(Number.isFinite(qty) ? qty : 0));
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, leftoverQty1830: safeQty } : item
      ),
      lastUpdatedAt: now,
    }));
  }, []);

  const applyMarkdownDiscount = useCallback(
    (itemId: string, discount: AllowedDiscount | null) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, appliedDiscount: discount } : item
        ),
        lastUpdatedAt: now,
      }));
    },
    []
  );

  const createQrPreorder = useCallback(
    (input: CreateQrPreorderInput): QrPreorderRecord | null => {
      const targetItem = state.items.find((item) => item.id === input.itemId);
      if (!targetItem) return null;

      const quantity = Math.max(1, Math.round(input.quantity || 1));
      const now = new Date().toISOString();
      const pickupCode = nextPickupCode(state.preorders);

      const newRecord: QrPreorderRecord = {
        id: `preorder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        pickupCode,
        itemId: targetItem.id,
        itemName: targetItem.name,
        itemNameEn: targetItem.nameEn,
        quantity,
        unitPrice: targetItem.price,
        totalPrice: targetItem.price * quantity,
        pickupTime: input.pickupTime || '17:30〜18:30',
        isRecurring: input.isRecurring,
        recurringWeekday: input.recurringWeekday || '毎週日曜',
        skippedThisWeek: false,
        entryChannel: input.entryChannel || 'shelf_qr',
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== targetItem.id) return item;
          return input.isRecurring
            ? {
                ...item,
                recurringPreorders: item.recurringPreorders + quantity,
              }
            : {
                ...item,
                oneTimePreorders: item.oneTimePreorders + quantity,
              };
        }),
        preorders: [newRecord, ...prev.preorders],
        lastUpdatedAt: now,
      }));

      return newRecord;
    },
    [state.items, state.preorders]
  );

  const toggleRecurringSkip = useCallback((preorderId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.preorders.find((p) => p.id === preorderId);
      if (!target || !target.isRecurring) return prev;

      const nextSkipped = !target.skippedThisWeek;
      const deltaQty = nextSkipped ? -target.quantity : target.quantity;

      return {
        ...prev,
        preorders: prev.preorders.map((p) =>
          p.id === preorderId ? { ...p, skippedThisWeek: nextSkipped } : p
        ),
        items: prev.items.map((item) => {
          if (item.id !== target.itemId) return item;
          return {
            ...item,
            recurringPreorders: Math.max(0, item.recurringPreorders + deltaQty),
          };
        }),
        lastUpdatedAt: now,
      };
    });
  }, []);

  const updateCfoParams = useCallback((partial: Partial<CfoSliderParams>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      cfoParams: {
        ...prev.cfoParams,
        ...partial,
      },
      lastUpdatedAt: now,
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState((prev) => {
      const nextState: FreshFlowState = {
        ...createInitialState(),
        locale: prev.locale,
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      } catch {
        // Ignore storage errors
      }
      return nextState;
    });
  }, []);

  return (
    <FreshFlowContext.Provider
      value={{
        state,
        isHydrated,
        setLocale,
        toggleLocale,
        setForecastWeather,
        setActualWeather1830,
        toggleSuddenRainRecovery,
        setIsLast60Minutes,
        adjustItemManualDelta,
        submitChiefOverride,
        setLeftoverQty1830,
        applyMarkdownDiscount,
        createQrPreorder,
        toggleRecurringSkip,
        updateCfoParams,
        resetDemoData,
      }}
    >
      {children}
    </FreshFlowContext.Provider>
  );
}

export function useFreshFlow(): FreshFlowContextValue {
  const ctx = useContext(FreshFlowContext);
  if (!ctx) {
    throw new Error('useFreshFlow must be used within a FreshFlowProvider');
  }
  return ctx;
}
