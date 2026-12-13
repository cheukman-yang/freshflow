import type { AiSource, Locale } from '@/types/freshflow';

const AIAND_ENDPOINT = 'https://api.aiand.com/v1/chat/completions';
const PRIMARY_MODEL = 'zai-org/glm-5.3-flash';
const FALLBACK_MODEL = 'google/gemma-4-31b-it';
const REQUEST_TIMEOUT_MS = 12_000;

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
  locale?: Locale;
}

interface AiResponseBody {
  rationale: string;
  rationaleJa: string;
  rationaleEn: string;
  nextEventFactorDeltaPct: number;
  learnedTag: string;
  learnedTagJa: string;
  learnedTagEn: string;
  source: AiSource;
}

interface ChatCompletionPayload {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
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
  const locale: Locale = body.locale === 'en' ? 'en' : 'ja';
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

function stripMarkdownCodeFence(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function parseLiveAiResponse(
  rawContent: string,
  fallback: AiResponseBody,
  locale: Locale
): AiResponseBody {
  const cleaned = stripMarkdownCodeFence(rawContent);
  let parsedJson: Partial<AiResponseBody> | null = null;

  try {
    parsedJson = JSON.parse(cleaned) as Partial<AiResponseBody>;
  } catch {
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsedJson = JSON.parse(jsonMatch[0]) as Partial<AiResponseBody>;
      } catch {
        parsedJson = null;
      }
    }
  }

  const hasValidJsonRationale =
    parsedJson !== null &&
    typeof parsedJson.rationale === 'string' &&
    parsedJson.rationale.trim().length > 0;

  if (hasValidJsonRationale && parsedJson) {
    const trimmedRationale = parsedJson.rationale!.trim();
    const deltaPct =
      typeof parsedJson.nextEventFactorDeltaPct === 'number' &&
      !Number.isNaN(parsedJson.nextEventFactorDeltaPct)
        ? clamp(Math.round(parsedJson.nextEventFactorDeltaPct), -15, 15)
        : fallback.nextEventFactorDeltaPct;
    const trimmedTag =
      typeof parsedJson.learnedTag === 'string' && parsedJson.learnedTag.trim()
        ? parsedJson.learnedTag.trim()
        : fallback.learnedTag;

    return {
      rationale: trimmedRationale,
      rationaleJa: locale === 'ja' ? trimmedRationale : fallback.rationaleJa,
      rationaleEn: locale === 'en' ? trimmedRationale : fallback.rationaleEn,
      nextEventFactorDeltaPct: deltaPct,
      learnedTag: trimmedTag,
      learnedTagJa: locale === 'ja' ? trimmedTag : fallback.learnedTagJa,
      learnedTagEn: locale === 'en' ? trimmedTag : fallback.learnedTagEn,
      source: 'ai& Live AI',
    };
  }

  // Fallback-proof text mode: adopt cleaned live response text directly as rationale
  const plainRationale = cleaned.replace(/\s*\n+\s*/g, ' ').trim();
  return {
    rationale: plainRationale,
    rationaleJa: locale === 'ja' ? plainRationale : fallback.rationaleJa,
    rationaleEn: locale === 'en' ? plainRationale : fallback.rationaleEn,
    nextEventFactorDeltaPct: fallback.nextEventFactorDeltaPct,
    learnedTag: fallback.learnedTag,
    learnedTagJa: fallback.learnedTagJa,
    learnedTagEn: fallback.learnedTagEn,
    source: 'ai& Live AI',
  };
}

async function callAiandChatCompletion(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(AIAND_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.2,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorBody = await res.text().catch(() => '');
      console.error('[api/ai] ai& API HTTP error', {
        model,
        status: res.status,
        body: errorBody,
      });
      return null;
    }

    const payload = (await res.json()) as ChatCompletionPayload;
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      console.error('[api/ai] ai& API returned empty content', {
        model,
        status: res.status,
      });
      return null;
    }

    return content;
  } catch (error) {
    console.error('[api/ai] ai& API request failed', {
      model,
      status: 'network_or_timeout',
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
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

  const locale: Locale = body.locale === 'en' ? 'en' : 'ja';
  const fallback = buildDeterministicFallback(body);
  const apiKey = process.env.AIAND_API_KEY;

  if (!isUsableApiKey(apiKey)) {
    return Response.json(fallback, { status: 200 });
  }

  const systemPrompt =
    locale === 'en'
      ? 'You must return ONLY a valid JSON object matching {"rationale": string, "nextEventFactorDeltaPct": integer, "learnedTag": string}. Do not include markdown code fences or any extra explanation.'
      : 'JSONのみを返してください。必ず有効なJSONオブジェクト {"rationale": "...", "nextEventFactorDeltaPct": 整数, "learnedTag": "..."} のみを出力し、説明文やマークダウン装飾を含めないでください。';

  const userPrompt =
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
          'ベテラン惣菜チーフの修正理由と現場メモを構造化し、次回同条件の予測補正係数と1行の日本語根拠をJSONのみで返してください。',
          `商品: ${body.itemName || '惣菜'}`,
          `4週同曜日平均(半額売切除外後): ${body.baseAvg ?? 25}個`,
          `現在推奨数: ${body.currentRecommended ?? 25}個`,
          `今回のチーフ手動調整: ${body.delta ?? 0}個`,
          `修正理由タグ: ${body.reasonLabel || '現場判断'}`,
          `現場メモ: ${body.memo || 'なし'}`,
          `翌日予報天気: ${body.forecastWeather || 'sunny'} / 本日18:30実績天気: ${body.actualWeather1830 || 'sunny'}`,
          '出力JSONスキーマ: {"rationale": "60〜100文字の簡潔な日本語根拠", "nextEventFactorDeltaPct": -15〜15の整数, "learnedTag": "12文字以内の学習タグ"}',
        ].join('\n');

  const primaryModel = process.env.AIAND_MODEL?.trim() || PRIMARY_MODEL;
  const modelsToTry =
    primaryModel === FALLBACK_MODEL
      ? [primaryModel]
      : [primaryModel, FALLBACK_MODEL];

  for (const model of modelsToTry) {
    const content = await callAiandChatCompletion(
      apiKey,
      model,
      systemPrompt,
      userPrompt
    );
    if (content) {
      return Response.json(parseLiveAiResponse(content, fallback, locale), {
        status: 200,
      });
    }
  }

  return Response.json(fallback, { status: 200 });
}
