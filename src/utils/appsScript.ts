import type {
  ArticleItem,
  ArticleStatus,
  DistributionRecord,
  PlatformConfig,
  PlatformDeliveryStatus,
  ShieldIconType,
  UploadedCoverImage,
} from '../types/pipeline';
import {
  buildAdaptationsForArticle,
  buildDeterministicCoverPrompts,
} from './adaptations';
import { buildDefaultSeoGeo, DEFAULT_COMPLIANCE_CHECKS } from './checks';

export const WEBAPP_URL_STORAGE_KEY = 'zion_webapp_url';

export function loadWebAppUrl(): string {
  try {
    return (window.localStorage.getItem(WEBAPP_URL_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveWebAppUrl(url: string): void {
  try {
    const clean = url.trim();
    if (clean) {
      window.localStorage.setItem(WEBAPP_URL_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(WEBAPP_URL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function isValidWebAppUrl(url: string): boolean {
  const clean = url.trim();
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function stripDataUrlPrefix(
  dataUrl: string,
  fallbackMime = 'image/png'
): { mimeType: string; base64Data: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return {
      mimeType: match[1],
      base64Data: match[2],
    };
  }
  return {
    mimeType: fallbackMime,
    base64Data: dataUrl,
  };
}

function normalizeStatus(raw: unknown, hasImages: boolean): ArticleStatus {
  const value = String(raw ?? '').trim().toLowerCase();
  if (
    value === 'опубликовано' ||
    value === 'published' ||
    value === 'done' ||
    value === 'ok'
  ) {
    return 'Опубликовано';
  }
  if (
    value === 'к публикации' ||
    value === 'ready' ||
    value === 'ready_to_publish' ||
    value === 'готов к публикации'
  ) {
    return 'К публикации';
  }
  if (
    value === 'нужна проверка' ||
    value === 'на проверке' ||
    value === 'проверка' ||
    value === 'needs_review' ||
    value === 'need_review' ||
    value === 'review' ||
    value === 'check'
  ) {
    return 'Нужна проверка';
  }
  if (
    value === 'ждёт обложку' ||
    value === 'ждет обложку' ||
    value === 'pending_cover' ||
    value === 'waiting_cover' ||
    value === 'needs_cover' ||
    value === 'draft'
  ) {
    return 'Ждёт обложку';
  }
  if (value === 'новая' || value === 'new' || value === 'queue') {
    return hasImages ? 'К публикации' : 'Новая';
  }
  return hasImages ? 'К публикации' : 'Новая';
}

const ENGLISH_MONTHS: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIsoDate(): string {
  return toLocalIsoDate(new Date());
}

export function parseDateToIso(raw?: string): string | null {
  if (!raw) return null;
  const clean = raw.trim();
  if (!clean) return null;

  // YYYY-MM-DD (optionally followed by time)
  const isoMatch = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:\b|T)/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  // DD.MM.YYYY
  const ruMatch = clean.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (ruMatch) {
    return `${ruMatch[3]}-${ruMatch[2].padStart(2, '0')}-${ruMatch[1].padStart(2, '0')}`;
  }

  // JS Date.toString() e.g. "Mon Dec 21 2026 13:00:00 GMT+0500 (...)"
  // Extract calendar date directly so timezone differences don't shift the day.
  const jsDateMatch = clean.match(
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{4})\b/i
  );
  if (jsDateMatch) {
    const month = ENGLISH_MONTHS[jsDateMatch[1].toLowerCase()];
    if (month) {
      return `${jsDateMatch[3]}-${month}-${jsDateMatch[2].padStart(2, '0')}`;
    }
  }

  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime())) {
    return toLocalIsoDate(parsed);
  }
  return null;
}

export function formatRussianDate(raw?: string): string {
  if (!raw) return '';
  const iso = parseDateToIso(raw);
  if (!iso) return raw.trim();
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return raw.trim();
  const localDate = new Date(y, m - 1, d);
  if (Number.isNaN(localDate.getTime())) return raw.trim();
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
    .format(localDate)
    .replace(/\s*г\.?$/, '')
    .trim();
}

export function extractReleaseNumber(id: string): number {
  const match = id.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

export function getPublishedChannelCount(
  article: ArticleItem,
  platforms: PlatformConfig[],
  distributionRecords: DistributionRecord[]
): number {
  const apiPlatforms = platforms.filter((p) => p.enabled && p.mode === 'API');
  const articleKey = article.id.trim().toLowerCase();
  const latestByPlatform = new Map<string, DistributionRecord>();
  for (const record of distributionRecords) {
    if (record.articleId.trim().toLowerCase() === articleKey) {
      latestByPlatform.set(record.platformId, record);
    }
  }
  let count = 0;
  for (const platform of apiPlatforms) {
    const dist = latestByPlatform.get(platform.id);
    const adaptation = article.adaptations[platform.id];
    const status = dist?.status || adaptation?.deliveryStatus || 'Ожидает';
    if (status === 'Опубликовано') count += 1;
  }
  return count;
}

export function isArticleGenerated(article: ArticleItem): boolean {
  if (typeof article.hasGeneratedText === 'boolean') {
    if (article.hasGeneratedText) return true;
    // Also allow statuses that inherently mean text is ready
    return (
      article.status === 'Ждёт обложку' ||
      article.status === 'Нужна проверка' ||
      article.status === 'К публикации' ||
      article.status === 'Опубликовано'
    );
  }
  if (
    article.status === 'Ждёт обложку' ||
    article.status === 'Нужна проверка' ||
    article.status === 'К публикации' ||
    article.status === 'Опубликовано'
  ) {
    return true;
  }
  const placeholder = `${article.topic}\n\n${article.thesis}`.trim();
  const body = article.masterArticleRu.trim();
  return body.length > 0 && body !== placeholder && body.length >= 60;
}

export function pickMostRelevantRelease(
  articles: ArticleItem[],
  platforms: PlatformConfig[],
  distributionRecords: DistributionRecord[]
): ArticleItem | undefined {
  if (articles.length === 0) return undefined;

  const totalChannels = Math.max(
    platforms.filter((p) => p.enabled && p.mode === 'API').length,
    8
  );
  const todayIso = getTodayIsoDate();

  const meta = articles.map((article) => {
    const publishedCount = getPublishedChannelCount(article, platforms, distributionRecords);
    const generated = isArticleGenerated(article);
    const dateIso = parseDateToIso(article.date);
    const isToday = dateIso === todayIso;
    const num = extractReleaseNumber(article.id);
    const isActivePending =
      article.status === 'Ждёт обложку' ||
      article.status === 'Нужна проверка' ||
      article.status === 'К публикации';
    return {
      article,
      publishedCount,
      generated,
      dateIso,
      isToday,
      num,
      isActivePending,
    };
  });

  // Priority 1: Already has generated text AND published < totalChannels
  const unfinishedGenerated = meta.filter(
    (m) => m.generated && m.publishedCount < totalChannels
  );
  if (unfinishedGenerated.length > 0) {
    unfinishedGenerated.sort((a, b) => {
      if (a.isToday !== b.isToday) return a.isToday ? -1 : 1;
      if (a.isActivePending !== b.isActivePending) return a.isActivePending ? -1 : 1;
      return a.num - b.num;
    });
    return unfinishedGenerated[0].article;
  }

  // Priority 2: If all generated are already 8/8 -> release with today's date
  const todayReleases = meta.filter((m) => m.isToday);
  if (todayReleases.length > 0) {
    todayReleases.sort((a, b) => b.num - a.num);
    return todayReleases[0].article;
  }

  // Priority 3: Last by number already published release (e.g. Z-002)
  const publishedReleases = meta.filter(
    (m) => m.article.status === 'Опубликовано' || m.publishedCount > 0
  );
  if (publishedReleases.length > 0) {
    publishedReleases.sort((a, b) => b.num - a.num);
    return publishedReleases[0].article;
  }

  // Final fallback: highest release number
  const byNumberDesc = [...meta].sort((a, b) => b.num - a.num);
  return byNumberDesc[0]?.article || articles[0];
}

function normalizeShieldIcon(raw: unknown, fallback: ShieldIconType = 'padlock'): ShieldIconType {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value === 'padlock' || value === 'handshake' || value === 'family' || value === 'magnifying glass') {
    return value;
  }
  return fallback;
}

function pickString(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && !Number.isNaN(val)) {
      return String(val);
    }
  }
  return undefined;
}

export function normalizeSheetArticles(
  rawList: unknown[],
  platforms: PlatformConfig[],
  existingArticles: ArticleItem[]
): ArticleItem[] {
  const existingMap = new Map(existingArticles.map((a) => [a.id, a]));
  const today = new Date().toISOString().slice(0, 10);

  return rawList.map((entry, idx) => {
    const row = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const rawId =
      pickString(row, ['id', 'articleId', 'article_id', 'ID', 'код']) ||
      `GS-${String(idx + 1).padStart(3, '0')}`;
    const existing = existingMap.get(rawId);

    const topic =
      pickString(row, ['topic', 'theme', 'тема', 'title', 'Тема']) ||
      existing?.topic ||
      `Выпуск ${rawId}`;
    const thesis =
      pickString(row, ['thesis', 'pain', 'summary', 'тезис', 'Боль / тезис']) ||
      existing?.thesis ||
      'Приватность по умолчанию и прямая связь без посредников';
    const targetUrl =
      pickString(row, ['targetUrl', 'target_url', 'url', 'link', 'ссылка', 'Целевая ссылка']) ||
      existing?.targetUrl ||
      'https://zioncity.app';
    const rawDate =
      pickString(row, ['date', 'publishDate', 'publish_date', 'дата', 'Дата']) ||
      existing?.date ||
      today;
    const date = parseDateToIso(rawDate) || rawDate;

    const headline =
      pickString(row, [
        'headline',
        'headline_article',
        'headlineArticle',
        'заголовок',
        'Заголовок',
      ]) ||
      existing?.headline ||
      topic;

    const rubric =
      pickString(row, ['rubric', 'рубрика', 'Рубрика']) || existing?.rubric;
    const category =
      pickString(row, ['category', 'категория', 'Категория', 'module', 'модуль']) ||
      existing?.category;
    const hook =
      pickString(row, ['hook', 'хук', 'Хук', 'teaser', 'тизер']) || existing?.hook;
    const headlineEn =
      pickString(row, ['headlineEn', 'headline_en', 'titleEn', 'title_en', 'enTitle']) ||
      existing?.headlineEn;

    const coverText = (
      pickString(row, ['coverText', 'cover_text', 'хук', 'Текст обложки']) ||
      existing?.coverText ||
      topic.split(/\s+/).slice(0, 3).join(' ') + '?!'
    ).toUpperCase();

    const shieldText = (
      pickString(row, ['shieldText', 'shield_text', 'щит', 'Текст щита']) ||
      existing?.shieldText ||
      'ЗАЩИТА ZION.CITY'
    ).toUpperCase();

    const shieldIcon = normalizeShieldIcon(
      row.shieldIcon ?? row.shield_icon ?? row.icon,
      existing?.shieldIcon || 'padlock'
    );

    const rawMasterArticle = pickString(row, [
      'masterArticleRu',
      'master_article_ru',
      'articleText',
      'article_text',
      'body',
      'content',
      'текст',
      'Статья',
    ]);
    const masterArticleRu =
      rawMasterArticle || existing?.masterArticleRu || `${topic}\n\n${thesis}`;

    let rawPrompts: Record<string, unknown> = {};
    let rawPromptsText = '';
    if (row.prompts && typeof row.prompts === 'object') {
      rawPrompts = row.prompts as Record<string, unknown>;
    } else if (typeof row.prompts === 'string' && row.prompts.trim()) {
      const trimmedPrompts = row.prompts.trim();
      try {
        const parsedPrompts = JSON.parse(trimmedPrompts);
        if (parsedPrompts && typeof parsedPrompts === 'object') {
          rawPrompts = parsedPrompts as Record<string, unknown>;
        } else {
          rawPromptsText = trimmedPrompts;
        }
      } catch {
        rawPromptsText = trimmedPrompts;
      }
    }
    const fallbackPrompts =
      existing?.prompts ||
      buildDeterministicCoverPrompts({
        headline,
        coverText,
        shieldText,
        shieldIcon,
        topic,
      });

    const prompts = {
      prompt_16_9:
        pickString(row, ['prompt_16_9', 'prompt16_9']) ||
        pickString(rawPrompts, ['prompt_16_9', 'prompt16_9']) ||
        rawPromptsText ||
        fallbackPrompts.prompt_16_9,
      prompt_1_1:
        pickString(row, ['prompt_1_1', 'prompt1_1']) ||
        pickString(rawPrompts, ['prompt_1_1', 'prompt1_1']) ||
        fallbackPrompts.prompt_1_1,
      prompt_4_5:
        pickString(row, ['prompt_4_5', 'prompt4_5']) ||
        pickString(rawPrompts, ['prompt_4_5', 'prompt4_5']) ||
        fallbackPrompts.prompt_4_5,
      prompt_youtube_16_9:
        pickString(row, ['prompt_youtube_16_9', 'promptYoutube16_9', 'prompt_ctr_16_9']) ||
        pickString(rawPrompts, ['prompt_youtube_16_9', 'promptYoutube16_9', 'prompt_ctr_16_9']) ||
        fallbackPrompts.prompt_youtube_16_9,
      prompt_text_free_16_9:
        pickString(row, ['prompt_text_free_16_9', 'promptTextFree16_9']) ||
        pickString(rawPrompts, ['prompt_text_free_16_9', 'promptTextFree16_9']) ||
        fallbackPrompts.prompt_text_free_16_9,
    };

    const images: UploadedCoverImage[] = existing?.images ? [...existing.images] : [];
    const remoteCoverUrl = pickString(row, [
      'coverUrl',
      'cover_url',
      'primaryCoverUrl',
      'primary_cover_url',
      'imageUrl',
      'image_url',
      'driveUrl',
      'drive_url',
      'обложка',
    ]);

    if (remoteCoverUrl) {
      const alreadyExists = images.some(
        (img) => img.driveUrl === remoteCoverUrl || img.dataUrl === remoteCoverUrl
      );
      if (!alreadyExists) {
        const demoted = images.map((img) => ({ ...img, isPrimary: false }));
        demoted.unshift({
          id: `drive-${rawId}`,
          name: `${rawId}_cover.jpg`,
          dataUrl: remoteCoverUrl,
          driveUrl: remoteCoverUrl,
          isPrimary: true,
          addedAt: new Date().toISOString(),
        });
        images.splice(0, images.length, ...demoted.slice(0, 8));
      }
    }

    const status = normalizeStatus(
      row.status ?? row.Статус ?? existing?.status,
      images.length > 0
    );

    const rawSeo =
      row.seoGeo && typeof row.seoGeo === 'object'
        ? (row.seoGeo as Record<string, unknown>)
        : {};
    const defaultSeo = buildDefaultSeoGeo({
      topic,
      thesis,
      headline,
      coverText,
      shieldText,
    });

    const seoGeo = {
      primaryQueryRu:
        pickString(rawSeo, ['primaryQueryRu', 'primary_query_ru']) ||
        pickString(row, ['seoQueryRu', 'seo_query_ru']) ||
        existing?.seoGeo?.primaryQueryRu ||
        defaultSeo.primaryQueryRu,
      primaryQueryEn:
        pickString(rawSeo, ['primaryQueryEn', 'primary_query_en']) ||
        pickString(row, ['seoQueryEn', 'seo_query_en']) ||
        existing?.seoGeo?.primaryQueryEn ||
        defaultSeo.primaryQueryEn,
      tldr:
        pickString(rawSeo, ['tldr']) ||
        pickString(row, ['seoTldr', 'seo_tldr', 'tldr']) ||
        existing?.seoGeo?.tldr ||
        defaultSeo.tldr,
      faq:
        pickString(rawSeo, ['faq']) ||
        pickString(row, ['seoFaq', 'seo_faq', 'faq']) ||
        existing?.seoGeo?.faq ||
        defaultSeo.faq,
      altDescriptions:
        pickString(rawSeo, ['altDescriptions', 'alt_descriptions']) ||
        pickString(row, ['seoAlt', 'seo_alt', 'altDescriptions']) ||
        existing?.seoGeo?.altDescriptions ||
        defaultSeo.altDescriptions,
    };

    const isReadyStatus =
      status === 'Ждёт обложку' ||
      status === 'Нужна проверка' ||
      status === 'К публикации' ||
      status === 'Опубликовано';
    const hasGeneratedText =
      Boolean(rawMasterArticle && rawMasterArticle.trim().length > 0) ||
      Boolean(existing?.hasGeneratedText) ||
      isReadyStatus;

    const article: ArticleItem = {
      id: rawId,
      date,
      topic,
      thesis,
      targetUrl,
      status,
      headline,
      coverText,
      shieldText,
      shieldIcon,
      masterArticleRu,
      hasGeneratedText,
      coverUrl: remoteCoverUrl || existing?.coverUrl,
      rubric,
      category,
      hook,
      headlineEn,
      prompts,
      platformCoverPrompts: existing?.platformCoverPrompts,
      images,
      adaptations: existing?.adaptations || {},
      seoGeo,
      complianceChecks: existing?.complianceChecks || { ...DEFAULT_COMPLIANCE_CHECKS },
    };

    article.adaptations = buildAdaptationsForArticle(article, platforms, true);
    return article;
  });
}

async function parseAppsScriptJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 120) || 'Ошибка сервера Apps Script'}`);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error('Apps Script вернул не-JSON ответ. Проверьте доступ Web App («Все»).');
  }
}

function isSafeHttpUrl(raw: string): boolean {
  const clean = raw.trim();
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizePlatformId(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (!s) return '';
  if (s.includes('blogger')) return 'blogger';
  if (s.includes('discord')) return 'discord';
  if (s.includes('bluesky') || s.includes('bsky')) return 'bluesky';
  if (s.includes('mastodon')) return 'mastodon';
  if (s.includes('facebook') || s === 'fb') return 'facebook';
  if (s.includes('dev.to') || s.includes('devto') || s === 'dev') return 'devto';
  if (s.includes('telegraph') || s.includes('telegra.ph')) return 'telegraph';
  if (s.includes('tumblr')) return 'tumblr';
  return s.replace(/[^a-z0-9]/g, '');
}

function normalizeDeliveryStatus(raw: unknown): PlatformDeliveryStatus {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value === 'опубликовано') {
    return 'Опубликовано';
  }
  if (value === 'ошибка') {
    return 'Ошибка';
  }
  return 'Ожидает';
}

export function normalizeDistributionRecords(rawList: unknown[]): DistributionRecord[] {
  const records: DistributionRecord[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;

    const articleId =
      pickString(row, [
        'articleId',
        'article_id',
        'issueId',
        'issue_id',
        'releaseId',
        'ID статьи',
        'id_статьи',
        'articleID',
        'ID',
        'id',
      ]) || '';

    const rawPlatform =
      pickString(row, [
        'platformId',
        'platform_id',
        'platform',
        'channel',
        'site',
        'service',
        'Площадка',
        'площадка',
        'name',
      ]) || '';

    const platformId = normalizePlatformId(rawPlatform);
    if (!articleId || !platformId) continue;

    const rawStatus =
      row.status ??
      row.deliveryStatus ??
      row.delivery_status ??
      row.state ??
      row['Статус'] ??
      row['статус'] ??
      row.result;

    const status = normalizeDeliveryStatus(rawStatus);

    const candidateUrl =
      pickString(row, [
        'url',
        'postUrl',
        'link',
        'post_url',
        'publishedUrl',
        'published_url',
        'permalink',
        'href',
        'URL',
        'Ссылка',
        'ссылка',
      ]) || '';
    const postUrl = candidateUrl && isSafeHttpUrl(candidateUrl) ? candidateUrl : undefined;

    const rawError =
      pickString(row, [
        'error',
        'errorMessage',
        'error_message',
        'err',
        'reason',
        'Ошибка',
        'ошибка',
        'details',
      ]) || undefined;

    const publishedAt = pickString(row, [
      'publishedAt',
      'published_at',
      'timestamp',
      'updatedAt',
      'date',
      'Дата',
      'дата',
    ]);

    records.push({
      articleId,
      platformId,
      platformName: rawPlatform,
      status,
      postUrl,
      error: status === 'Ошибка' ? rawError : undefined,
      publishedAt,
    });
  }
  return records;
}

export interface SheetGetResponse {
  ok: boolean;
  articles?: unknown[];
  distribution?: unknown[];
  error?: string;
}

export async function fetchSheetArticles(webAppUrl: string): Promise<SheetGetResponse> {
  const res = await fetch(webAppUrl.trim(), {
    method: 'GET',
    redirect: 'follow',
  });
  return parseAppsScriptJson<SheetGetResponse>(res);
}

export async function postAppsScript<T extends { ok: boolean; error?: string }>(
  webAppUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(webAppUrl.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  return parseAppsScriptJson<T>(res);
}

export async function uploadCoverToDrive(
  webAppUrl: string,
  params: {
    articleId: string;
    fileName: string;
    mimeType: string;
    base64Data: string;
    isPrimary: boolean;
    aspectRatio: '16:9' | '1:1' | '4:5';
    hasText: boolean;
    targetChannel: string;
  }
): Promise<{ ok: boolean; url?: string; error?: string }> {
  return postAppsScript<{ ok: boolean; url?: string; error?: string }>(webAppUrl, {
    action: 'uploadCover',
    articleId: params.articleId,
    fileName: params.fileName,
    mimeType: params.mimeType,
    base64Data: params.base64Data,
    isPrimary: params.isPrimary,
    aspectRatio: params.aspectRatio,
    hasText: params.hasText,
    targetChannel: params.targetChannel,
  });
}

export interface PublishScriptResponse {
  ok: boolean;
  published?: number;
  publishedCount?: number;
  errors?: number | string[];
  errorCount?: number;
  message?: string;
  error?: string;
}

export async function triggerScriptGenerate(
  webAppUrl: string
): Promise<{ ok: boolean; articleId?: string; message?: string; error?: string }> {
  return postAppsScript<{ ok: boolean; articleId?: string; message?: string; error?: string }>(
    webAppUrl,
    { action: 'generate' }
  );
}

export interface PublishCoverMapEntry {
  url: string;
  targetChannel: string;
  aspectRatio: string;
  hasText: boolean;
  isPrimary: boolean;
}

export async function triggerScriptPublish(
  webAppUrl: string,
  coverMap?: PublishCoverMapEntry[]
): Promise<PublishScriptResponse> {
  return postAppsScript<PublishScriptResponse>(webAppUrl, {
    action: 'publish',
    ...(coverMap ? { coverMap } : {}),
  });
}
