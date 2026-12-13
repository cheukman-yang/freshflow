export type Locale = 'ja' | 'en';

export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy' | 'sudden_rain';

export type OverrideReasonId =
  | 'sports_day'
  | 'nearby_sale'
  | 'payday'
  | 'rain_drop'
  | 'school_holiday'
  | 'veteran_intuition';

export type AiSource = 'ai& Live AI' | 'aiand' | 'fallback';

export type AllowedDiscount = 0 | 20 | 30 | 50;

export interface OverrideLog {
  id: string;
  itemId: string;
  itemName: string;
  itemNameEn?: string;
  timestamp: string;
  delta: number;
  reasonId?: OverrideReasonId;
  reasonLabel: string;
  reasonLabelEn?: string;
  memo: string;
  memoEn?: string;
  aiRationale: string;
  aiRationaleEn?: string;
  aiNextForecastDeltaPct: number;
  learnedTag?: string;
  learnedTagEn?: string;
  locale?: Locale;
  source: AiSource;
}

export interface DeliItem {
  id: string;
  name: string;
  nameEn: string;
  category: '弁当' | 'おにぎり・寿司' | '揚げ物・惣菜' | '麺・サラダ';
  price: number;
  costRate: number;
  weightKg: number;
  fourWeekSameWeekdayAvgTotal: number;
  fourWeekHalfPriceSoldAvg: number;
  fourWeekSameWeekdayAvgExclHalfPrice: number;
  yesterdaySales: number;
  eventFactor: number;
  chiefManualDelta: number;
  oneTimePreorders: number;
  recurringPreorders: number;
  leftoverQty1830: number;
  appliedDiscount: AllowedDiscount | null;
  aiRationale: string;
  aiRationaleEn?: string;
  lastOverrideReason?: string;
  lastOverrideMemo?: string;
}

export interface PlanBreakdown {
  baseDemand: number;
  excludedHalfPrice: number;
  weatherFactor: number;
  weatherDelta: number;
  eventFactor: number;
  eventDelta: number;
  chiefManualDelta: number;
  oneTimePreorders: number;
  recurringPreorders: number;
  coreFormulaQty: number;
  recommendedQty: number;
}

export interface MarkdownRecommendation {
  suggestedDiscount: AllowedDiscount;
  discountedPrice: number;
  costFloorPrice: number;
  grossProfitPerPack: number;
  isCostFloorSafe: boolean;
  isCostFloorClamped: boolean;
  isWeatherRecoveryTriggered: boolean;
  isLast60Minutes: boolean;
  reason: string;
  reasonEn: string;
  avoidedDisposalCost: number;
  estimatedNetRecoveryYen: number;
}

export interface QrPreorderRecord {
  id: string;
  pickupCode: string;
  itemId: string;
  itemName: string;
  itemNameEn?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  pickupTime: string;
  isRecurring: boolean;
  recurringWeekday: string;
  skippedThisWeek: boolean;
  entryChannel: 'shelf_qr' | 'receipt_qr';
  createdAt: string;
}

export interface CfoSliderParams {
  wasteReductionPct: number;
  markdownReductionPct: number;
  cannibalisationDeductionPct: number;
}

export interface CfoSimulationResult {
  pilot5Store12WkGrossBenefit: number;
  pilot5Store12WkNetValue: number;
  annual85StoreWasteSavings: number;
  annual85StoreMarkdownSavings: number;
  annual85StoreGrossBenefit: number;
  annual85StoreCannibalisationDeduction: number;
  annual85StoreNetValue: number;
  operatingProfitImpactPct: number;
  storeAnnualCostYen: number;
  storeAnnualReturnYen: number;
  storeRoiMultiple: number;
  weatherRecoveryDailySavingsPerStore: number;
  weatherRecoveryAnnual85StoreSavings: number;
}

export interface FreshFlowState {
  locale: Locale;
  forecastWeather: WeatherCondition;
  actualWeather1830: WeatherCondition;
  isLast60Minutes: boolean;
  items: DeliItem[];
  overrideLogs: OverrideLog[];
  preorders: QrPreorderRecord[];
  cfoParams: CfoSliderParams;
  lastUpdatedAt: string;
}
