import { WEATHER_LABELS } from '@/data/mockData';
import type {
  AllowedDiscount,
  CfoSimulationResult,
  CfoSliderParams,
  DeliItem,
  Locale,
  MarkdownRecommendation,
  PlanBreakdown,
  WeatherCondition,
} from '@/types/freshflow';

export const DISPOSAL_FEE_PER_KG = 95;
export const DEFAULT_COST_RATE = 0.52;
export const VETERAN_WASTE_RATE_PCT = 3.2;
export const OTHERS_WASTE_RATE_PCT = 6.3;
export const CURRENT_FORECAST_ERROR_PCT = 27;
export const ALLOWED_DISCOUNTS: AllowedDiscount[] = [0, 20, 30, 50];

const ANNUAL_85_WASTE_BASE = 950_000_000;
const ANNUAL_85_MARKDOWN_BASE = 1_020_000_000;
const YAMABUKI_OPERATING_PROFIT = 870_000_000;
const STORE_ANNUAL_COST_YEN = 600_000;

export function getWeatherFactor(weather: WeatherCondition): number {
  return WEATHER_LABELS[weather].factor;
}

export function calculatePlanBreakdown(
  item: DeliItem,
  forecastWeather: WeatherCondition
): PlanBreakdown {
  const baseDemand = item.fourWeekSameWeekdayAvgExclHalfPrice;
  const excludedHalfPrice = item.fourWeekHalfPriceSoldAvg;
  const weatherFactor = getWeatherFactor(forecastWeather);
  const weatherAdjusted = Math.round(baseDemand * weatherFactor);
  const weatherDelta = weatherAdjusted - baseDemand;
  const coreFormulaBase = Math.round(
    baseDemand * weatherFactor * item.eventFactor
  );
  const eventDelta = coreFormulaBase - weatherAdjusted;
  const chiefManualDelta = item.chiefManualDelta;
  const oneTimePreorders = item.oneTimePreorders;
  const recurringPreorders = item.recurringPreorders;
  const coreFormulaQty =
    coreFormulaBase + oneTimePreorders + recurringPreorders;
  const recommendedQty = Math.max(0, coreFormulaQty + chiefManualDelta);

  return {
    baseDemand,
    excludedHalfPrice,
    weatherFactor,
    weatherDelta,
    eventFactor: item.eventFactor,
    eventDelta,
    chiefManualDelta,
    oneTimePreorders,
    recurringPreorders,
    coreFormulaQty,
    recommendedQty,
  };
}

export function calculateMarkdownRecommendation(
  item: DeliItem,
  forecastWeather: WeatherCondition,
  actualWeather1830: WeatherCondition,
  isLast60Minutes: boolean
): MarkdownRecommendation {
  const costFloorPrice = Math.ceil(item.price * item.costRate);
  let suggestedDiscount: AllowedDiscount = 0;
  let isWeatherRecoveryTriggered = false;
  let reason = '在庫適正のため定価販売を維持します（10%刻みは使用しません）';
  let reasonEn =
    'Stock is on pace; keep full price (10% step is eliminated).';

  if (isLast60Minutes) {
    if (
      item.leftoverQty1830 >= 8 ||
      (actualWeather1830 === 'sudden_rain' && item.leftoverQty1830 >= 5)
    ) {
      suggestedDiscount = 50;
      isWeatherRecoveryTriggered =
        actualWeather1830 === 'sudden_rain' && forecastWeather !== 'sudden_rain';
      reason =
        actualWeather1830 === 'sudden_rain'
          ? '閉店60分前・急な雨による残数増のため半額帯（52%原価下限ガード適用）で廃棄ゼロを優先します'
          : '閉店60分前のため半額帯（52%原価下限ガード適用）で早期売り切りを推奨します';
      reasonEn =
        actualWeather1830 === 'sudden_rain'
          ? 'Final 60 min + sudden rain surge: 50% tier with 52% cost-floor guardrail to prevent waste.'
          : 'Final 60 min: 50% tier with 52% cost-floor guardrail for rapid sell-through.';
    } else if (item.leftoverQty1830 >= 4) {
      suggestedDiscount = 30;
      isWeatherRecoveryTriggered =
        actualWeather1830 === 'sudden_rain' && forecastWeather !== 'sudden_rain';
      reason = '閉店60分前・残数4個以上のため30%引で売り切りを推奨します';
      reasonEn = 'Final 60 min with 4+ packs left: recommend 30% OFF.';
    } else if (item.leftoverQty1830 >= 2) {
      suggestedDiscount = 20;
      reason = '閉店60分前のため20%引で無理なく消化します';
      reasonEn = 'Final 60 min: recommend 20% OFF for steady clearance.';
    } else {
      suggestedDiscount = 0;
      reason = '残数僅少のため定価のまま売り切り見込みです';
      reasonEn = 'Minimal stock left; expected to sell out at full price.';
    }
  } else if (actualWeather1830 === 'sudden_rain') {
    if (item.leftoverQty1830 >= 9) {
      suggestedDiscount = 30;
      isWeatherRecoveryTriggered = true;
      reason =
        '予報晴れ→18:30急な雨を検知。残数9個以上のため前倒し30%引で廃棄回避を推奨します';
      reasonEn =
        'Forecast Sunny -> 18:30 Sudden Rain detected (9+ left): early 30% OFF to prevent waste.';
    } else if (item.leftoverQty1830 >= 5) {
      suggestedDiscount = 20;
      isWeatherRecoveryTriggered = true;
      reason =
        '18:30急な雨による客足減を検知。残数5個以上のため20%引で早期消化を推奨します';
      reasonEn =
        '18:30 Sudden Rain traffic drop detected (5+ left): early 20% OFF recommended.';
    } else {
      suggestedDiscount = 0;
      reason = '急な雨ですが残数少なめのため、現時点では定価販売を維持します';
      reasonEn = 'Sudden rain, but low leftover count; hold full price for now.';
    }
  } else if (actualWeather1830 === 'rainy') {
    if (item.leftoverQty1830 >= 11) {
      suggestedDiscount = 20;
      reason = '雨天により回転鈍化・残数11個以上のため20%引を推奨します';
      reasonEn = 'Rainy slowdown with 11+ packs left: recommend 20% OFF.';
    } else {
      suggestedDiscount = 0;
      reason = '雨天見込み通りの在庫水準のため定価販売を維持します';
      reasonEn = 'Stock matches rainy forecast; hold full price.';
    }
  } else {
    if (item.leftoverQty1830 >= 13) {
      suggestedDiscount = 20;
      reason = '18:30時点の残数が13個以上のため20%引で計画消化します';
      reasonEn = '13+ packs left at 18:30: recommend 20% OFF clearance.';
    } else {
      suggestedDiscount = 0;
      reason = '定価販売で計画通り消化見込みです（値引き不要）';
      reasonEn = 'On track to sell out at full price (no markdown needed).';
    }
  }

  const rawDiscounted = Math.round(item.price * (1 - suggestedDiscount / 100));
  const discountedPrice = Math.max(rawDiscounted, costFloorPrice);
  const isCostFloorSafe = discountedPrice >= costFloorPrice;
  const isCostFloorClamped =
    suggestedDiscount > 0 && rawDiscounted < costFloorPrice;
  const grossProfitPerPack = discountedPrice - costFloorPrice;
  const avoidedDisposalCost = Math.round(
    item.leftoverQty1830 * item.weightKg * DISPOSAL_FEE_PER_KG
  );
  const estimatedNetRecoveryYen =
    suggestedDiscount > 0
      ? Math.round(
          item.leftoverQty1830 * 0.75 * grossProfitPerPack +
            item.leftoverQty1830 * 0.75 * item.weightKg * DISPOSAL_FEE_PER_KG
        )
      : 0;

  return {
    suggestedDiscount,
    discountedPrice,
    costFloorPrice,
    grossProfitPerPack,
    isCostFloorSafe,
    isCostFloorClamped,
    isWeatherRecoveryTriggered,
    isLast60Minutes,
    reason,
    reasonEn,
    avoidedDisposalCost,
    estimatedNetRecoveryYen,
  };
}

export function formatMarkdownTierLabel(
  rec: MarkdownRecommendation,
  locale: Locale
): string {
  if (rec.suggestedDiscount === 0) {
    return locale === 'en' ? 'Full Price (0%)' : '定価維持 0%';
  }
  const priceText = formatYen(rec.discountedPrice, locale);
  if (rec.suggestedDiscount === 50 && rec.isCostFloorClamped) {
    return locale === 'en'
      ? `50% Tier (Cost-Floor ${priceText})`
      : `半額帯（原価下限適用）→ ${priceText}`;
  }
  return locale === 'en'
    ? `${rec.suggestedDiscount}% OFF → ${priceText}`
    : `${rec.suggestedDiscount}%引 → ${priceText}`;
}

export function formatMarkdownBadgeOnly(
  rec: MarkdownRecommendation,
  locale: Locale
): string {
  if (rec.suggestedDiscount === 0) {
    return locale === 'en' ? 'Full Price' : '定価維持';
  }
  if (rec.suggestedDiscount === 50 && rec.isCostFloorClamped) {
    return locale === 'en'
      ? '50% Tier (Cost-Floor)'
      : '半額帯（原価下限適用）';
  }
  return locale === 'en'
    ? `${rec.suggestedDiscount}% OFF`
    : `${rec.suggestedDiscount}%引`;
}

export function calculateCfoSimulation(
  params: CfoSliderParams,
  items: DeliItem[],
  forecastWeather: WeatherCondition,
  actualWeather1830: WeatherCondition,
  isLast60Minutes: boolean
): CfoSimulationResult {
  const annual85StoreWasteSavings = Math.round(
    ANNUAL_85_WASTE_BASE * (params.wasteReductionPct / 100)
  );
  const annual85StoreMarkdownSavings = Math.round(
    ANNUAL_85_MARKDOWN_BASE * (params.markdownReductionPct / 100) * 0.5
  );
  const annual85StoreGrossBenefit =
    annual85StoreWasteSavings + annual85StoreMarkdownSavings;
  const annual85StoreCannibalisationDeduction = Math.round(
    annual85StoreGrossBenefit * (params.cannibalisationDeductionPct / 100)
  );
  const annual85StoreNetValue =
    annual85StoreGrossBenefit - annual85StoreCannibalisationDeduction;
  const operatingProfitImpactPct = Number(
    ((annual85StoreNetValue / YAMABUKI_OPERATING_PROFIT) * 100).toFixed(1)
  );

  const pilot5Store12WkGrossBenefit = Math.round(
    (annual85StoreGrossBenefit / 85) * 5 * (12 / 52)
  );
  const pilot5Store12WkNetValue = Math.round(
    (annual85StoreNetValue / 85) * 5 * (12 / 52)
  );

  const totalItemRecoveryYen = items.reduce((acc, item) => {
    const rec = calculateMarkdownRecommendation(
      item,
      forecastWeather,
      actualWeather1830,
      isLast60Minutes
    );
    return acc + rec.estimatedNetRecoveryYen;
  }, 0);

  const weatherRecoveryDailySavingsPerStore = Math.round(
    totalItemRecoveryYen * 2.5
  );
  const weatherRecoveryAnnual85StoreSavings =
    weatherRecoveryDailySavingsPerStore * 45 * 85;

  const storeAnnualCostYen = STORE_ANNUAL_COST_YEN;
  const storeAnnualReturnYen =
    Math.round(annual85StoreNetValue / 85) +
    Math.max(250_000, Math.round(weatherRecoveryDailySavingsPerStore * 45));
  const storeRoiMultiple = Number(
    (storeAnnualReturnYen / storeAnnualCostYen).toFixed(1)
  );

  return {
    pilot5Store12WkGrossBenefit,
    pilot5Store12WkNetValue,
    annual85StoreWasteSavings,
    annual85StoreMarkdownSavings,
    annual85StoreGrossBenefit,
    annual85StoreCannibalisationDeduction,
    annual85StoreNetValue,
    operatingProfitImpactPct,
    storeAnnualCostYen,
    storeAnnualReturnYen,
    storeRoiMultiple,
    weatherRecoveryDailySavingsPerStore,
    weatherRecoveryAnnual85StoreSavings,
  };
}

export function formatYen(amount: number, locale: Locale = 'ja'): string {
  const rounded = Math.round(amount);
  const numberLocale = locale === 'en' ? 'en-US' : 'ja-JP';
  if (rounded < 0) {
    return `-¥${Math.abs(rounded).toLocaleString(numberLocale)}`;
  }
  return `¥${rounded.toLocaleString(numberLocale)}`;
}

export function formatManYen(amount: number, locale: Locale = 'ja'): string {
  if (locale === 'en') {
    const sign = amount < 0 ? '-' : '';
    const abs = Math.abs(amount);
    if (abs === 0) return '¥0';
    if (abs >= 10_000_000) {
      return `${sign}¥${(abs / 1_000_000).toFixed(1)}M`;
    }
    if (abs >= 1_000_000) {
      return `${sign}¥${(abs / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}¥${Math.round(abs / 1_000).toLocaleString('en-US')}k`;
    }
    return `${sign}¥${Math.round(abs).toLocaleString('en-US')}`;
  }

  const man = Math.round(amount / 10_000);
  return `${man.toLocaleString('ja-JP')}万円`;
}
