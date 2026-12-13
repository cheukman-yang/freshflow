import type {
  CfoSliderParams,
  DeliItem,
  FreshFlowState,
  OverrideLog,
  OverrideReasonId,
  QrPreorderRecord,
  WeatherCondition,
} from '@/types/freshflow';

export const OVERRIDE_REASONS: Array<{
  id: OverrideReasonId;
  label: string;
  labelEn: string;
  suggestedDelta: number;
  defaultMemo: string;
  defaultMemoEn: string;
}> = [
  {
    id: 'sports_day',
    label: '近隣運動会・行事',
    labelEn: 'Local Sports Day / Event',
    suggestedDelta: 5,
    defaultMemo: '近所の小学校で運動会・地域行事あり',
    defaultMemoEn: 'Nearby elementary school sports day / community event',
  },
  {
    id: 'nearby_sale',
    label: '競合特売・チラシ',
    labelEn: 'Competitor Flyer Sale',
    suggestedDelta: -4,
    defaultMemo: '近隣スーパーのチラシ特売と競合',
    defaultMemoEn: 'Competing supermarket flyer promotion nearby',
  },
  {
    id: 'payday',
    label: '給料日・年金日',
    labelEn: 'Payday / Pension Day',
    suggestedDelta: 4,
    defaultMemo: '給料日・年金支給日のため高単価弁当が伸長',
    defaultMemoEn: 'Payday / pension payout driving higher-ticket bento demand',
  },
  {
    id: 'rain_drop',
    label: '急な雨・冷え込み',
    labelEn: 'Sudden Rain / Cold Snap',
    suggestedDelta: -5,
    defaultMemo: '夕方からの急な降雨・気温低下で来客減',
    defaultMemoEn: 'Evening sudden rain & temperature drop reducing foot traffic',
  },
  {
    id: 'school_holiday',
    label: '学校休み・連休',
    labelEn: 'School Break / Holiday',
    suggestedDelta: 3,
    defaultMemo: '学校休みで昼〜夕方の家族まとめ買い増',
    defaultMemoEn: 'School break boosting family multi-pack purchases',
  },
  {
    id: 'veteran_intuition',
    label: 'チーフ現場勘',
    labelEn: 'Chief Floor Intuition',
    suggestedDelta: 2,
    defaultMemo: '売場・客層の手応えによる微調整',
    defaultMemoEn: 'Fine adjustment from live floor pace & shopper mix',
  },
];

export const WEATHER_LABELS: Record<
  WeatherCondition,
  { ja: string; en: string; factor: number }
> = {
  sunny: { ja: '晴れ', en: 'Sunny', factor: 1.0 },
  cloudy: { ja: 'くもり', en: 'Cloudy', factor: 0.95 },
  rainy: { ja: '雨', en: 'Rainy', factor: 0.8 },
  sudden_rain: { ja: '急な雨（夕方〜）', en: 'Sudden Rain (Evening)', factor: 0.78 },
};

export const CATEGORY_LABELS: Record<
  DeliItem['category'],
  { ja: string; en: string }
> = {
  弁当: { ja: '弁当', en: 'Bento' },
  'おにぎり・寿司': { ja: 'おにぎり・寿司', en: 'Onigiri & Sushi' },
  '揚げ物・惣菜': { ja: '揚げ物・惣菜', en: 'Fried & Sides' },
  '麺・サラダ': { ja: '麺・サラダ', en: 'Noodles & Salad' },
};

export const WEEKDAY_LABELS: Record<string, { ja: string; en: string }> = {
  毎週月曜: { ja: '毎週月曜', en: 'Every Mon' },
  毎週火曜: { ja: '毎週火曜', en: 'Every Tue' },
  毎週水曜: { ja: '毎週水曜', en: 'Every Wed' },
  毎週木曜: { ja: '毎週木曜', en: 'Every Thu' },
  毎週金曜: { ja: '毎週金曜', en: 'Every Fri' },
  毎週土曜: { ja: '毎週土曜', en: 'Every Sat' },
  毎週日曜: { ja: '毎週日曜', en: 'Every Sun' },
};

export const INITIAL_ITEMS: DeliItem[] = [
  {
    id: 'karaage-bento',
    name: '唐揚げ弁当',
    nameEn: 'Karaage Bento',
    category: '弁当',
    price: 398,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 40,
    fourWeekHalfPriceSoldAvg: 6,
    fourWeekSameWeekdayAvgExclHalfPrice: 34,
    yesterdaySales: 22,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 2,
    recurringPreorders: 2,
    leftoverQty1830: 11,
    appliedDiscount: null,
    aiRationale:
      '直近4週の同曜日平均40個から半額売切6個を除外した定価需要34個に、店頭・定期予約4個を加算しています。',
    aiRationaleEn:
      '4-wk same-weekday avg (40) minus half-price sell-outs (6) gives 34 full-price demand, plus 4 QR pre-orders.',
  },
  {
    id: 'sake-nori-bento',
    name: '鮭のり弁当',
    nameEn: 'Salmon Nori Bento',
    category: '弁当',
    price: 428,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 33,
    fourWeekHalfPriceSoldAvg: 5,
    fourWeekSameWeekdayAvgExclHalfPrice: 28,
    yesterdaySales: 35,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 1,
    recurringPreorders: 1,
    leftoverQty1830: 8,
    appliedDiscount: null,
    aiRationale:
      '前日実績35個の一時的な振れに引きずられず、4週同曜日の定価需要28個を基準に安定製造を推奨します。',
    aiRationaleEn:
      'Ignores yesterday spike (35); anchors on 28 full-price 4-wk same-weekday baseline for steady production.',
  },
  {
    id: 'katsuju',
    name: 'ロースかつ重',
    nameEn: 'Pork Cutlet Rice Bowl',
    category: '弁当',
    price: 498,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 28,
    fourWeekHalfPriceSoldAvg: 4,
    fourWeekSameWeekdayAvgExclHalfPrice: 24,
    yesterdaySales: 18,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 2,
    recurringPreorders: 1,
    leftoverQty1830: 9,
    appliedDiscount: null,
    aiRationale:
      '高単価帯のため半額処分4個を除いた24個を基準とし、予約3個を加えて夕方ピーク向けに製造します。',
    aiRationaleEn:
      'Excludes 4 half-price markdowns on high-ticket SKU; 24 baseline + 3 QR pre-orders for evening peak.',
  },
  {
    id: 'onigiri-set',
    name: '鶏五目おにぎりセット',
    nameEn: 'Chicken Gomoku Onigiri Set',
    category: 'おにぎり・寿司',
    price: 328,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 35,
    fourWeekHalfPriceSoldAvg: 5,
    fourWeekSameWeekdayAvgExclHalfPrice: 30,
    yesterdaySales: 26,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 1,
    recurringPreorders: 1,
    leftoverQty1830: 7,
    appliedDiscount: null,
    aiRationale:
      '4週同曜日の定価需要30個が安定基盤です。半額売切5個を除外することで過剰仕込みを防ぎます。',
    aiRationaleEn:
      'Steady 30 full-price baseline; excluding 5 half-price packs prevents chronic over-prepping.',
  },
  {
    id: 'croquette-mix',
    name: 'コロッケ＆メンチ盛合せ',
    nameEn: 'Croquette & Menchi Mix',
    category: '揚げ物・惣菜',
    price: 298,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 43,
    fourWeekHalfPriceSoldAvg: 7,
    fourWeekSameWeekdayAvgExclHalfPrice: 36,
    yesterdaySales: 44,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 0,
    recurringPreorders: 1,
    leftoverQty1830: 12,
    appliedDiscount: null,
    aiRationale:
      '夕方の副菜需要が高く、半額売切7個を除いた36個が適正基準。18:30在庫の回転見極めが重要です。',
    aiRationaleEn:
      'High evening side-dish demand: 36 excl. 7 half-price packs. Monitor 18:30 turnover closely.',
  },
  {
    id: 'potato-salad',
    name: 'ポテトサラダ大',
    nameEn: 'Large Potato Salad',
    category: '麺・サラダ',
    price: 258,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 30,
    fourWeekHalfPriceSoldAvg: 4,
    fourWeekSameWeekdayAvgExclHalfPrice: 26,
    yesterdaySales: 20,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 1,
    recurringPreorders: 1,
    leftoverQty1830: 6,
    appliedDiscount: null,
    aiRationale:
      '定価帯での買上率が安定しており、4週同曜日平均（半額除外26個）＋予約2個でロス率3%台を維持できます。',
    aiRationaleEn:
      'Stable full-price sell-through: 26 (excl. half-price) + 2 pre-orders keeps waste near 3%.',
  },
  {
    id: 'yakisoba',
    name: '焼きそばパック',
    nameEn: 'Yakisoba Pack',
    category: '麺・サラダ',
    price: 358,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 27,
    fourWeekHalfPriceSoldAvg: 5,
    fourWeekSameWeekdayAvgExclHalfPrice: 22,
    yesterdaySales: 31,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 0,
    recurringPreorders: 1,
    leftoverQty1830: 8,
    appliedDiscount: null,
    aiRationale:
      '前日実績31個は特売要因を含み過大です。半額売切5個を除いた4週同曜日22個を基準に算出しています。',
    aiRationaleEn:
      'Yesterday (31) was inflated by a promo; anchored on 22 full-price 4-wk same-weekday demand.',
  },
  {
    id: 'makunouchi',
    name: '幕の内弁当',
    nameEn: 'Makunouchi Bento',
    category: '弁当',
    price: 548,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 21,
    fourWeekHalfPriceSoldAvg: 3,
    fourWeekSameWeekdayAvgExclHalfPrice: 18,
    yesterdaySales: 14,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 1,
    recurringPreorders: 1,
    leftoverQty1830: 6,
    appliedDiscount: null,
    aiRationale:
      '単価¥548の主力弁当のため廃棄コスト影響が大きく、定価需要18個＋予約2個の堅実な計画を推奨します。',
    aiRationaleEn:
      'High waste cost per unit (¥548): conservative 18 full-price demand + 2 pre-orders recommended.',
  },
  {
    id: 'chicken-nanban',
    name: 'チキン南蛮弁当',
    nameEn: 'Chicken Nanban Bento',
    category: '弁当',
    price: 458,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 30,
    fourWeekHalfPriceSoldAvg: 5,
    fourWeekSameWeekdayAvgExclHalfPrice: 25,
    yesterdaySales: 19,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 1,
    recurringPreorders: 1,
    leftoverQty1830: 9,
    appliedDiscount: null,
    aiRationale:
      '4週同曜日平均30個のうち半額消化5個を除外した25個をベースに、予約2個を上乗せしています。',
    aiRationaleEn:
      '25 full-price 4-wk same-weekday demand (30 minus 5 half-price) plus 2 QR pre-orders.',
  },
  {
    id: 'sukeroku',
    name: '助六寿司',
    nameEn: 'Sukeroku Sushi',
    category: 'おにぎり・寿司',
    price: 398,
    costRate: 0.52,
    weightKg: 0.4,
    fourWeekSameWeekdayAvgTotal: 24,
    fourWeekHalfPriceSoldAvg: 4,
    fourWeekSameWeekdayAvgExclHalfPrice: 20,
    yesterdaySales: 27,
    eventFactor: 1.0,
    chiefManualDelta: 0,
    oneTimePreorders: 0,
    recurringPreorders: 1,
    leftoverQty1830: 7,
    appliedDiscount: null,
    aiRationale:
      'シニア層の夕方需要が堅調。半額除外後の定価需要20個に定期予約1個を加味した計画数です。',
    aiRationaleEn:
      'Steady senior evening demand: 20 full-price baseline (excl. 4 half-price) + 1 recurring order.',
  },
];

export const INITIAL_PREORDERS: QrPreorderRecord[] = [
  {
    id: 'preorder-yb-101',
    pickupCode: 'YB-101',
    itemId: 'karaage-bento',
    itemName: '唐揚げ弁当',
    itemNameEn: 'Karaage Bento',
    quantity: 2,
    unitPrice: 398,
    totalPrice: 796,
    pickupTime: '17:30〜18:30',
    isRecurring: true,
    recurringWeekday: '毎週日曜',
    skippedThisWeek: false,
    entryChannel: 'shelf_qr',
    createdAt: '2026-12-13T11:20:00+09:00',
  },
  {
    id: 'preorder-yb-102',
    pickupCode: 'YB-102',
    itemId: 'sake-nori-bento',
    itemName: '鮭のり弁当',
    itemNameEn: 'Salmon Nori Bento',
    quantity: 1,
    unitPrice: 428,
    totalPrice: 428,
    pickupTime: '18:00〜19:00',
    isRecurring: true,
    recurringWeekday: '毎週日曜',
    skippedThisWeek: false,
    entryChannel: 'receipt_qr',
    createdAt: '2026-12-13T12:05:00+09:00',
  },
];

export const DEFAULT_CFO_PARAMS: CfoSliderParams = {
  wasteReductionPct: 20,
  markdownReductionPct: 15,
  cannibalisationDeductionPct: 25,
};

const SEEDED_OVERRIDE_LOG: OverrideLog = {
  id: 'override-seed-1',
  itemId: 'karaage-bento',
  itemName: '唐揚げ弁当',
  itemNameEn: 'Karaage Bento',
  timestamp: '2026-12-13T16:40:00+09:00',
  delta: 5,
  reasonId: 'sports_day',
  reasonLabel: '近隣運動会・行事',
  reasonLabelEn: 'Local Sports Day / Event',
  memo: '近所の小学校で地域行事・スポーツ大会あり。夕方ファミリー需要を見込み上積み',
  memoEn:
    'Nearby elementary school sports event; added packs for evening family demand',
  aiRationale:
    'ベテランの知見「近隣運動会・行事」を構造化タグ化し学習しました。類似行事日の次回推奨係数に+6%を反映します。',
  aiRationaleEn:
    'Captured veteran tacit knowledge "Local Sports Day / Event" into a structured tag; next similar event forecast factor adjusted by +6%.',
  aiNextForecastDeltaPct: 6,
  learnedTag: '地域行事・ファミリー需要増',
  learnedTagEn: 'Local Event / Family Surge',
  locale: 'ja',
  source: 'fallback',
};

export function createInitialState(): FreshFlowState {
  return {
    locale: 'ja',
    forecastWeather: 'sunny',
    actualWeather1830: 'sunny',
    isLast60Minutes: false,
    items: INITIAL_ITEMS.map((item) => ({ ...item })),
    overrideLogs: [{ ...SEEDED_OVERRIDE_LOG }],
    preorders: INITIAL_PREORDERS.map((preorder) => ({ ...preorder })),
    cfoParams: { ...DEFAULT_CFO_PARAMS },
    lastUpdatedAt: '2026-12-13T17:00:00+09:00',
  };
}
