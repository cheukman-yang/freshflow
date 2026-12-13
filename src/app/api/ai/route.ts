import OpenAI from 'openai';

type AiLocale = 'ja' | 'en';

interface AiRequestBody {
  itemName?: string;
  itemNameEn?: string;
  baseAvg?: number;
  currentRecommended?: number;
  delta?: number;
  reasonLabel?: string;
  reasonLabelEn?: string;
  memo?: string;
  forecastWeather?: string;
  actualWeather1830?: string;
  locale?: AiLocale;
}

interface AiResponseBody {
  rationale: string;
  rationaleJa: string;
  rationaleEn: string;
  nextEventFactorDeltaPct: number;
  learnedTag: string;
  learnedTagJa: string;
  learnedTagEn: string;
  source: 'aiand' | 'fallback';
}

const DUMMY_KEYS = new Set([
  'dummy',
  'test',
  'placeholder',
  'changeme',
  'your_api_key',
  'your-api-key',
  'none',
  'null',
  'undefined',
]);

function isUsableApiKey(rawKey: string | undefined): rawKey is string {
  if (!rawKey) return false;
  const trimmed = rawKey.trim();
  if (trimmed.length < 10) return false;
  const lower = trimmed.toLowerCase();
  if (DUMMY_KEYS.has(lower)) return false;
  if (
    lower.startsWith('your_') ||
    lower.startsWith('your-') ||
    lower.startsWith('replace') ||
    lower.includes('example')
  ) {
    return false;
  }
  return true;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildDeterministicFallback(body: AiRequestBody): AiResponseBody {
  const locale: AiLocale = body.locale === 'en' ? 'en' : 'ja';
  const itemNameJa = body.itemName?.trim() || '惣菜商品';
  const itemNameEn = body.itemNameEn?.trim() || itemNameJa;
  const baseAvg = typeof body.baseAvg === 'number' ? body.baseAvg : 25;
  const delta = typeof body.delta === 'number' ? body.delta : 0;
  const reasonLabelJa = body.reasonLabel?.trim() || 'チーフ現場判断';
  const reasonLabelEn = body.reasonLabelEn?.trim() || reasonLabelJa;
  const memo = body.memo?.trim() || '';
  const combinedText = `${reasonLabelJa} ${reasonLabelEn} ${memo}`.toLowerCase();

  let learnedTagJa = '現場ノウハウ蓄積';
  let learnedTagEn = 'Chief Floor Tacit Tag';
  let nextEventFactorDeltaPct =
    baseAvg > 0 ? clamp(Math.round((delta / baseAvg) * 100), -12, 12) : 0;

  if (/運動会|行事|祭り|イベント|大会|sports|festival|event/.test(combinedText)) {
    learnedTagJa = '地域行事・イベント需要';
    learnedTagEn = 'Local Event Demand';
    nextEventFactorDeltaPct =
      delta !== 0
        ? clamp(Math.round((delta / Math.max(1, baseAvg)) * 100), 3, 12)
        : 6;
  } else if (/特売|競合|チラシ|安売り|sale|competitor|flyer|promo/.test(combinedText)) {
    learnedTagJa = '競合特売・流入減';
    learnedTagEn = 'Competitor Promo Dip';
    nextEventFactorDeltaPct =
      delta !== 0
        ? clamp(Math.round((delta / Math.max(1, baseAvg)) * 100), -12, -2)
        : -5;
  } else if (/給料|年金|ボーナス|25日|15日|payday|pension|bonus/.test(combinedText)) {
    learnedTagJa = '給料日・高単価伸長';
    learnedTagEn = 'Payday Ticket Lift';
    nextEventFactorDeltaPct =
      delta !== 0
        ? clamp(Math.round((delta / Math.max(1, baseAvg)) * 100), 2, 10)
        : 5;
  } else if (/雨|冷え|台風|雪|寒|rain|cold|storm|snow/.test(combinedText)) {
    learnedTagJa = '天候急変・客足減';
    learnedTagEn = 'Weather Traffic Drop';
    nextEventFactorDeltaPct =
      delta !== 0
        ? clamp(Math.round((delta / Math.max(1, baseAvg)) * 100), -12, -3)
        : -6;
  } else if (/連休|学校|休み|休日|家族|holiday|break|weekend|family/.test(combinedText)) {
    learnedTagJa = '休日・家族まとめ買い';
    learnedTagEn = 'Holiday Family Pack Lift';
    nextEventFactorDeltaPct =
      delta !== 0
        ? clamp(Math.round((delta / Math.max(1, baseAvg)) * 100), 2, 10)
        : 4;
  } else if (nextEventFactorDeltaPct === 0 && delta !== 0) {
    nextEventFactorDeltaPct = delta > 0 ? 3 : -3;
  }

  const sign = delta > 0 ? `+${delta}` : `${delta}`;
  const pctSign =
    nextEventFactorDeltaPct > 0
      ? `+${nextEventFactorDeltaPct}`
      : `${nextEventFactorDeltaPct}`;

  const memoSnippet = memo
    ? `（「${memo.slice(0, 28)}${memo.length > 28 ? '…' : ''}」）`
    : '';
  const memoSnippetEn = memo
    ? ` ("${memo.slice(0, 42)}${memo.length > 42 ? '...' : ''}")`
    : '';

  const rationaleJa = `${itemNameJa}の4週同曜日平均（半額除外 ${baseAvg}個）に対し、チーフ知見「${reasonLabelJa}」${memoSnippet}による${sign}個調整を学習。次回同条件の予測係数を${pctSign}%に自動補正します。`;
  const rationaleEn = `Against ${itemNameEn}'s 4-wk same-weekday avg (${baseAvg} full-price), learned chief override "${reasonLabelEn}"${memoSnippetEn} (${sign} pcs). Next matching forecast factor adjusted by ${pctSign}%.`;

  return {
    rationale: locale === 'en' ? rationaleEn : rationaleJa,
    rationaleJa,
    rationaleEn,
    nextEventFactorDeltaPct,
    learnedTag: locale === 'en' ? learnedTagEn : learnedTagJa,
    learnedTagJa,
    learnedTagEn,
    source: 'fallback',
  };
}

export async function POST(request: Request): Promise<Response> {
  let body: AiRequestBody = {};
  try {
    const parsed = (await request.json()) as unknown;
    if (parsed && typeof parsed === 'object') {
      body = parsed as AiRequestBody;
    }
  } catch {
    return Response.json(buildDeterministicFallback(body), { status: 200 });
  }

  const locale: AiLocale = body.locale === 'en' ? 'en' : 'ja';
  const fallback = buildDeterministicFallback(body);
  const apiKey = process.env.AIAND_API_KEY;

  if (!isUsableApiKey(apiKey)) {
    return Response.json(fallback, { status: 200 });
  }

  try {
    const client = new OpenAI({
      apiKey,
      baseURL: 'https://api.aiand.com/v1',
      timeout: 2800,
      maxRetries: 0,
    });

    const prompt =
      locale === 'en'
        ? [
            'You are FreshFlow, the deli production AI for Supermarket Yamabuki.',
            'Structure the veteran chief override reason and floor memo into a next-forecast adjustment % and a concise 1-line English rationale.',
            `Item: ${body.itemNameEn || body.itemName || 'Deli item'}`,
            `4-wk same-weekday avg (excl. half-price): ${body.baseAvg ?? 25} pcs`,
            `Current recommended qty: ${body.currentRecommended ?? 25} pcs`,
            `Chief manual delta: ${body.delta ?? 0} pcs`,
            `Reason tag: ${body.reasonLabelEn || body.reasonLabel || 'Floor judgment'}`,
            `Floor memo: ${body.memo || 'None'}`,
            `Next-day forecast weather: ${body.forecastWeather || 'sunny'} / Today 18:30 actual: ${body.actualWeather1830 || 'sunny'}`,
            'JSON schema: {"rationale": "1-2 concise English sentences under 160 chars", "nextEventFactorDeltaPct": integer -15..15, "learnedTag": "short English tag <= 28 chars"}',
          ].join('\n')
        : [
            'あなたはスーパーマーケット「やまぶき」の惣菜発注AI「FreshFlow」です。',
            'ベテラン惣菜チーフの修正理由と現場メモを構造化し、次回同条件の予測補正係数と1行の日本語根拠をJSONで返してください。',
            `商品: ${body.itemName || '惣菜'}`,
            `4週同曜日平均(半額売切除外後): ${body.baseAvg ?? 25}個`,
            `現在推奨数: ${body.currentRecommended ?? 25}個`,
            `今回のチーフ手動調整: ${body.delta ?? 0}個`,
            `修正理由タグ: ${body.reasonLabel || '現場判断'}`,
            `現場メモ: ${body.memo || 'なし'}`,
            `前日予報天気: ${body.forecastWeather || 'sunny'} / 18:30実績天気: ${body.actualWeather1830 || 'sunny'}`,
            '出力JSONスキーマ: {"rationale": "60〜100文字の簡潔な日本語根拠", "nextEventFactorDeltaPct": -15〜15の整数, "learnedTag": "12文字以内の学習タグ"}',
          ].join('\n');

    const completion = await client.chat.completions.create({
      model: process.env.AIAND_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            locale === 'en'
              ? 'Return valid JSON only with no markdown or extra text.'
              : '必ず有効なJSONオブジェクトのみを返してください。余計なマークダウンや説明文は含めないでください。',
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return Response.json(fallback, { status: 200 });
    }

    const parsedJson = JSON.parse(content) as Partial<AiResponseBody>;
    if (
      typeof parsedJson.rationale !== 'string' ||
      !parsedJson.rationale.trim() ||
      typeof parsedJson.nextEventFactorDeltaPct !== 'number' ||
      Number.isNaN(parsedJson.nextEventFactorDeltaPct)
    ) {
      return Response.json(fallback, { status: 200 });
    }

    const trimmedRationale = parsedJson.rationale.trim();
    const trimmedTag =
      typeof parsedJson.learnedTag === 'string' && parsedJson.learnedTag.trim()
        ? parsedJson.learnedTag.trim()
        : fallback.learnedTag;

    const result: AiResponseBody = {
      rationale: trimmedRationale,
      rationaleJa: locale === 'ja' ? trimmedRationale : fallback.rationaleJa,
      rationaleEn: locale === 'en' ? trimmedRationale : fallback.rationaleEn,
      nextEventFactorDeltaPct: clamp(
        Math.round(parsedJson.nextEventFactorDeltaPct),
        -15,
        15
      ),
      learnedTag: trimmedTag,
      learnedTagJa: locale === 'ja' ? trimmedTag : fallback.learnedTagJa,
      learnedTagEn: locale === 'en' ? trimmedTag : fallback.learnedTagEn,
      source: 'aiand',
    };

    return Response.json(result, { status: 200 });
  } catch {
    return Response.json(fallback, { status: 200 });
  }
}
