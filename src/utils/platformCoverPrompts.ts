import type { ArticleItem, PlatformLang } from '../types/pipeline';

export type PlatformCoverId =
  | 'blogger'
  | 'devto'
  | 'telegraph'
  | 'discord'
  | 'bluesky'
  | 'facebook'
  | 'mastodon'
  | 'tumblr';

export interface PlatformCoverSpec {
  id: PlatformCoverId;
  name: string;
  lang: PlatformLang;
  aspectRatio: '16:9' | '1:1' | '4:5';
  dimensions: string;
  sizeLabel: string;
  defaultNote: string;
}

export const PLATFORM_COVER_SPECS: PlatformCoverSpec[] = [
  {
    id: 'blogger',
    name: 'Google Blogger',
    lang: 'RU',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    defaultNote: 'Главный русский постер по сюжету статьи',
  },
  {
    id: 'devto',
    name: 'Dev.to',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    defaultNote: 'Крупная редакционная метафора статьи',
  },
  {
    id: 'telegraph',
    name: 'Telegraph',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    defaultNote: 'Кинематографичная сцена из жизни героя',
  },
  {
    id: 'discord',
    name: 'Discord',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    defaultNote: 'Эмоциональный крупный план (CTR)',
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    defaultNote: 'Смелый лаконичный плакатный кадр',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    lang: 'EN',
    aspectRatio: '1:1',
    dimensions: '1080×1080',
    sizeLabel: '1:1 · 1080×1080',
    defaultNote: 'Квадратный контраст проблемы и выхода',
  },
  {
    id: 'mastodon',
    name: 'Mastodon',
    lang: 'EN',
    aspectRatio: '1:1',
    dimensions: '1080×1080',
    sizeLabel: '1:1 · 1080×1080',
    defaultNote: 'Необычный квадратный ракурс сверху / макро',
  },
  {
    id: 'tumblr',
    name: 'Tumblr',
    lang: 'EN',
    aspectRatio: '4:5',
    dimensions: '1080×1350',
    sizeLabel: '4:5 · 1080×1350',
    defaultNote: 'Вертикальный журнальный постер 4:5',
  },
];

export interface StoredPromptEntry {
  prompt: string;
  note?: string;
}

export interface StoredArticleCoverPrompts {
  articleId: string;
  source: 'gemini' | 'sheet';
  updatedAt: string;
  items: Partial<Record<PlatformCoverId, StoredPromptEntry>>;
}

const CYRILLIC_RE = /[а-яёА-ЯЁ]/;

const BANNED_CLICHE_RE =
  /\b(carpenter|craftsman|craftsmen|electrician|blueprints|rating\s+stars?|trash\s+bin|handshake|diorama|wrench|invoice|middleman|split\s+contrast|glowing\s+blue\s+globe|bayterek|cracked\s+smartphones?|shield\/lock|padlock|glassmorphism|shield\s+badge|holographic\s+blue\s+globe)\b/gi;

export function getPromptsStorageKey(articleId: string): string {
  return `zion_prompts_${articleId.trim()}`;
}

export function hasCyrillic(text: string): boolean {
  return CYRILLIC_RE.test(text);
}

export function containsBannedCliche(text: string): boolean {
  BANNED_CLICHE_RE.lastIndex = 0;
  return BANNED_CLICHE_RE.test(text);
}

export function stripBannedCliches(text: string): string {
  BANNED_CLICHE_RE.lastIndex = 0;
  return text
    .replace(BANNED_CLICHE_RE, '')
    .replace(/\bwith\s+white\s+icon\b/gi, '')
    .replace(/\bin\s+composition\b/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\s*([,.;:])/g, '$2')
    .trim();
}

export function stripCyrillic(text: string): string {
  if (!hasCyrillic(text)) return text;
  return text
    .replace(/[«»„“]/g, '"')
    .replace(/[а-яёА-ЯЁ]+/g, '')
    .replace(/""\s*/g, '')
    .replace(/\(\s*[,;:\s]*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

export function loadStoredArticlePrompts(
  articleId: string
): StoredArticleCoverPrompts | null {
  try {
    const raw = window.localStorage.getItem(getPromptsStorageKey(articleId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredArticleCoverPrompts;
    if (!parsed || parsed.articleId !== articleId || !parsed.items) return null;

    // Invalidate stale cached prompts if any item contains old clichés or Cyrillic on EN cards
    for (const spec of PLATFORM_COVER_SPECS) {
      const entry = parsed.items[spec.id];
      if (!entry || !entry.prompt || !entry.prompt.trim()) return null;
      if (containsBannedCliche(entry.prompt)) return null;
      if (spec.lang === 'EN' && hasCyrillic(entry.prompt)) return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredArticlePrompts(data: StoredArticleCoverPrompts): void {
  try {
    window.localStorage.setItem(
      getPromptsStorageKey(data.articleId),
      JSON.stringify(data)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function simpleHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickVariant<T>(list: T[], seed: number, offset = 0): T {
  return list[(seed + offset) % list.length];
}

function buildRussianTrigger(article: ArticleItem): string {
  const cover = (article.coverText || '').trim();
  if (cover && hasCyrillic(cover) && cover.length <= 36) {
    return cover.toUpperCase();
  }
  const hook = (article.hook || '').trim();
  if (hook && hasCyrillic(hook) && hook.length <= 36) {
    return hook.toUpperCase();
  }
  const headline = (article.headline || article.topic || '').trim();
  const firstClause = headline.split(/[—:?!.]/)[0]?.trim() || headline;
  const words = firstClause.split(/\s+/).filter(Boolean).slice(0, 4);
  if (words.length === 0) return 'ЧТО СКРЫВАЮТ?';
  const joined = words.join(' ').toUpperCase();
  return /[!?]$/.test(joined) ? joined : `${joined}!`;
}

function deriveEnglishBannerHook(article: ArticleItem, seed: number): string {
  const enHeadline = (article.headlineEn || '').trim();
  if (enHeadline && !hasCyrillic(enHeadline)) {
    const words = enHeadline
      .replace(/[^\w\s'?!-]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4);
    if (words.length >= 2) {
      return words.join(' ').toUpperCase();
    }
  }
  const enQuery = (article.seoGeo?.primaryQueryEn || '').trim();
  if (enQuery && !hasCyrillic(enQuery)) {
    const words = enQuery
      .replace(/[^\w\s'?!-]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4);
    if (words.length >= 2) {
      return words.join(' ').toUpperCase();
    }
  }
  const topicWords = extractEnglishTopicKeywords(article);
  if (topicWords.length >= 2) {
    const pair = `${topicWords[seed % topicWords.length]} ${
      topicWords[(seed + 1) % topicWords.length]
    }`.toUpperCase();
    return `${pair}!`;
  }
  return pickVariant(
    [
      'HIDDEN TRUTH!',
      'WAKE UP CALL',
      'WHO PAYS MORE?',
      'STOP THE NOISE',
      'TAKE IT BACK',
      'REAL COST?',
      'READ BEFORE CLICK',
      'SEE CLEARLY NOW',
    ],
    seed
  );
}

const RU_TO_EN_CONCEPTS: Array<{ pattern: RegExp; en: string }> = [
  { pattern: /реклам|баннер|таргет/i, en: 'intrusive advertising banners' },
  { pattern: /прибыл|доход|деньг|бюджет|цен|переплат|комисс/i, en: 'shrinking profit and hidden costs' },
  { pattern: /сем[ья]|реб[ёе]нок|дети|родител|дом/i, en: 'family life at home' },
  { pattern: /экран|скролл|лент|телефон|гаджет|автовоспр/i, en: 'endless glowing screen feeds' },
  { pattern: /данн|утек|переписк|чат|метадан|дневник|журнал/i, en: 'private messages and personal notes' },
  { pattern: /слежк|трекер|шпион|профил/i, en: 'hidden tracking trails' },
  { pattern: /почт|спам|письм|ящик|рассылк|фишинг/i, en: 'overflowing inbox mail and junk flyers' },
  { pattern: /новост|паник|заголовк|медиа|фейк/i, en: 'loud panic headlines and tabloids' },
  { pattern: /календар|распис|опозд|кружк|план|утро|график/i, en: 'chaotic morning wall schedules and clocks' },
  { pattern: /сосед|город|двор|круг|своих|встреч/i, en: 'warm sunlit neighborhood courtyard' },
  { pattern: /репутац|довери|отзыв|зв[ёе]зд|рейтинг|накрут/i, en: 'fake inflated ratings versus honest trust' },
  { pattern: /ии|нейросет|бот|алгоритм|робот/i, en: 'automated bots versus genuine human expression' },
  { pattern: /время|фокус|вниман|устал|выгор|тишин/i, en: 'precious attention and quiet focus' },
  { pattern: /приват|свобод|контрол|защит/i, en: 'personal digital freedom' },
  { pattern: /бизнес|мастер|заказ|клиент|услуг|работ/i, en: 'independent local specialists and loyal clients' },
  { pattern: /вечер|сон|ночь|комнат|стол/i, en: 'quiet evening atmosphere indoors' },
  { pattern: /покупк|магазин|скидк|акци|товар/i, en: 'noisy flashy retail storefronts' },
  { pattern: /общен|разговор|друз|люд/i, en: 'real face-to-face human conversation' },
];

function extractEnglishTopicKeywords(article: ArticleItem): string[] {
  const corpus = [
    article.headline,
    article.topic,
    article.rubric,
    article.category,
    article.hook,
    article.thesis,
    article.masterArticleRu?.slice(0, 700),
  ]
    .filter(Boolean)
    .join(' ');

  const matched: string[] = [];
  for (const item of RU_TO_EN_CONCEPTS) {
    if (item.pattern.test(corpus)) {
      matched.push(item.en);
    }
  }
  return matched;
}

function extractCleanedSheetSeeds(article: ArticleItem): string[] {
  const rawList = [
    article.prompts?.prompt_16_9,
    article.prompts?.prompt_1_1,
    article.prompts?.prompt_4_5,
    article.prompts?.prompt_youtube_16_9,
    article.prompts?.prompt_text_free_16_9,
  ];

  const seeds: string[] = [];
  const seen = new Set<string>();

  for (const raw of rawList) {
    if (!raw || typeof raw !== 'string') continue;
    const cleaned = stripCyrillic(stripBannedCliches(raw))
      .replace(/no text,?\s*no letters[^.]*\.?/gi, '')
      .replace(/no watermarks[^.]*\.?/gi, '')
      .replace(/exact\s+(english|russian)[^.]*\.?/gi, '')
      .replace(/aspect\s+ratio\s+\d+:\d+[^.,;)]*/gi, '')
      .replace(/\b\d{3,4}x\d{3,4}\b/gi, '')
      .replace(/\b(16:9|1:1|4:5)\b/gi, '')
      .replace(/reading\s+"[^"]*"/gi, '')
      .trim();

    if (cleaned.length < 30) continue;

    // Split into meaningful clauses so each of the 8 cards gets a distinct visual seed
    const parts = cleaned
      .split(/\.\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 28 && s.length <= 220);

    for (const part of parts) {
      const key = part.toLowerCase().slice(0, 48);
      if (!seen.has(key)) {
        seen.add(key);
        seeds.push(part.replace(/\.+$/, ''));
      }
    }
  }

  return seeds;
}

const CAMERA_DIRECTIONS = [
  'wide-angle 24mm cinematic establishing frame with deep perspective',
  'tight 85mm shallow-depth editorial macro close-up',
  'expressive eye-level candid documentary 35mm shot',
  'dynamic tilted low-angle action shot with energetic leading lines',
  'bold geometric graphic poster shot with strong negative space',
  'dramatic side-lit dual-plane composition contrasting two realities',
  'striking overhead flat-lay perspective bathed in directional sunlight',
  'tall vertical heroic frame pulling the eye from foreground straight upward',
];

const COLOR_MOODS = [
  'crimson-vermilion highlights, electric amber accents, deep ink shadows',
  'burnt orange spotlight, cobalt midnight shadows, crisp ivory rim light',
  'vivid signal yellow flare, deep emerald dusk tones, warm tungsten key light',
  'saturated magenta-red edge bounce, icy teal haze, rich charcoal contrast',
  'punchy scarlet-gold contrast with razor-sharp bone-white highlights',
  'deep indigo twilight contrasted with blazing warm sunrise orange',
  'vibrant coral-red sparks slicing through moody slate-black shadows',
  'radiant lemon-gold beams cutting cleanly across saturated plum darkness',
];

const SETTINGS_POOL = [
  'sunlit city rooftop terrace at golden hour',
  'rain-slicked evening avenue glowing with storefront reflections',
  'busy modern studio desk stacked with physical objects and bright key lights',
  'warm sunlit cafe table beside tall rain-streaked glass windows',
  'dramatic theater stage bathed in a single piercing spotlight beam',
  'open suburban street crossing at crisp dawn light',
  'minimal dark obsidian photography cyclorama with crisp rim lighting',
  'bright kitchen hallway lit by sharp diagonal morning sunbeams',
  'vintage post-office corridor with brass fixtures and warm tungsten glow',
  'elevated pedestrian bridge overlooking bustling evening city traffic',
];

export function buildPromptsFromArticleAndSheet(
  article: ArticleItem
): StoredArticleCoverPrompts {
  const seed = simpleHash(`${article.id}::${article.headline}::${article.topic}`);
  const sheetSeeds = extractCleanedSheetSeeds(article);
  const enConcepts = extractEnglishTopicKeywords(article);
  const ruTrigger = buildRussianTrigger(article);

  const fallbackThemePhrase =
    enConcepts.length > 0
      ? enConcepts.slice(0, 3).join(', ')
      : `everyday visual tension inspired by issue ${article.id}`;

  const items: Partial<Record<PlatformCoverId, StoredPromptEntry>> = {};

  PLATFORM_COVER_SPECS.forEach((spec, idx) => {
    const cardSeed = simpleHash(`${article.id}::${spec.id}::${idx}`);
    const sheetSlice = sheetSeeds[idx % sheetSeeds.length] || '';
    const camera = CAMERA_DIRECTIONS[idx];
    const palette = pickVariant(COLOR_MOODS, seed, idx * 3);
    const setting = pickVariant(SETTINGS_POOL, seed + idx * 7);
    const conceptFocus =
      enConcepts.length > 0
        ? enConcepts[idx % enConcepts.length]
        : fallbackThemePhrase;

    const rawVisualIdea = sheetSlice
      ? `${sheetSlice}. Distinct focal twist centered on ${conceptFocus} in a ${setting}`
      : `Vivid editorial scene centered on ${conceptFocus}, captured in a ${setting}`;

    const visualCore = stripCyrillic(stripBannedCliches(rawVisualIdea));
    const exactSize =
      spec.aspectRatio === '16:9'
        ? '16:9 (1280x720 pixels)'
        : spec.aspectRatio === '1:1'
          ? '1:1 (1080x1080 pixels)'
          : '4:5 (1080x1350 pixels)';

    if (spec.id === 'blogger') {
      const prompt = stripBannedCliches(
        `High-contrast photorealistic editorial poster, exact aspect ratio ${exactSize}. Visual scene for article "${article.id}": ${visualCore}. Camera: ${camera}. Color palette: ${palette}. Intense cinematic rim light, sharp photorealistic texture, dramatic high-CTR focal hook. Prominent bold tilted uppercase banner on a torn crimson-and-yellow brush plaque. EXACT Russian Cyrillic text on banner: "${ruTrigger}". Ensure razor-sharp, correctly spelled Cyrillic lettering, no extra text, no English words, no watermarks.`
      );
      items[spec.id] = {
        prompt,
        note: `Главный RU-постер для «${article.id}» (${spec.sizeLabel})`,
      };
      return;
    }

    const enBanner = deriveEnglishBannerHook(article, cardSeed + idx);
    const prompt = stripCyrillic(
      stripBannedCliches(
        `High-contrast photorealistic editorial poster, exact aspect ratio ${exactSize}. Unique visual concept: ${visualCore}. Camera: ${camera}. Color palette: ${palette}. Intense cinematic lighting, ultra-sharp depth, bold scroll-stopping composition. Crisp uppercase headline placed cleanly on a high-contrast painted tape banner. EXACT English text on banner: "${enBanner}". No Cyrillic letters. Only English typography, no watermarks.`
      )
    );

    items[spec.id] = {
      prompt,
      note: `${spec.defaultNote} · ${spec.sizeLabel}`,
    };
  });

  return {
    articleId: article.id,
    source: 'sheet',
    updatedAt: new Date().toISOString(),
    items,
  };
}

export async function requestGeminiCoverPrompts(
  article: ArticleItem,
  signal?: AbortSignal
): Promise<StoredArticleCoverPrompts> {
  const res = await fetch('/api/generate-cover-prompts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      articleId: article.id,
      title: article.headline || article.topic,
      category: article.rubric || article.category || '',
      hook: article.hook || article.thesis || article.coverText || '',
      masterText: article.masterArticleRu || '',
      sheetPrompts: article.prompts || {},
    }),
  });

  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    prompts?: Array<{ id?: string; prompt?: string; note?: string }>;
  };

  if (!res.ok || !Array.isArray(data.prompts)) {
    throw new Error(data.error || 'Не удалось сгенерировать 8 промптов через Gemini.');
  }

  const fallback = buildPromptsFromArticleAndSheet(article);
  const items: Partial<Record<PlatformCoverId, StoredPromptEntry>> = {};

  for (const spec of PLATFORM_COVER_SPECS) {
    const found = data.prompts.find((p) => p.id === spec.id);
    if (found && found.prompt && found.prompt.trim().length > 20) {
      let cleanPrompt = stripBannedCliches(found.prompt);
      if (spec.lang === 'EN') {
        cleanPrompt = stripCyrillic(cleanPrompt);
        if (!/no cyrillic letters/i.test(cleanPrompt)) {
          cleanPrompt = `${cleanPrompt.replace(/\.+$/, '')}. No Cyrillic letters.`;
        }
      }
      items[spec.id] = {
        prompt: cleanPrompt,
        note: found.note?.trim() || spec.defaultNote,
      };
    } else {
      items[spec.id] = fallback.items[spec.id];
    }
  }

  return {
    articleId: article.id,
    source: 'gemini',
    updatedAt: new Date().toISOString(),
    items,
  };
}
