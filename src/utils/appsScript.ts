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
    const date =
      pickString(row, ['date', 'publishDate', 'publish_date', 'дата', 'Дата']) ||
      existing?.date ||
      today;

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

    const masterArticleRu =
      pickString(row, [
        'masterArticleRu',
        'master_article_ru',
        'articleText',
        'article_text',
        'body',
        'content',
        'текст',
        'Статья',
      ]) ||
      existing?.masterArticleRu ||
      `${topic}\n\n${thesis}`;

    const rawPrompts =
      row.prompts && typeof row.prompts === 'object'
        ? (row.prompts as Record<string, unknown>)
        : {};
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
        fallbackPrompts.prompt_16_9,
      prompt_1_1:
        pickString(row, ['prompt_1_1', 'prompt1_1']) ||
        pickString(rawPrompts, ['prompt_1_1', 'prompt1_1']) ||
        fallbackPrompts.prompt_1_1,
      prompt_4_5:
        pickString(row, ['prompt_4_5', 'prompt4_5']) ||
        pickString(rawPrompts, ['prompt_4_5', 'prompt4_5']) ||
        fallbackPrompts.prompt_4_5,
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
        images.splice(0, images.length, ...demoted.slice(0, 6));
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
      prompts,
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
  if (
    value === 'опубликовано' ||
    value === 'published' ||
    value === 'ok' ||
    value === 'api ok' ||
    value === 'success' ||
    value === 'done' ||
    value === 'sent' ||
    value === 'отправлено' ||
    value === 'готово' ||
    value === 'true' ||
    value === '200'
  ) {
    return 'Опубликовано';
  }
  if (
    value.includes('ошибка') ||
    value.includes('error') ||
    value.includes('fail') ||
    value === 'false' ||
    value === 'blocked'
  ) {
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
  }
): Promise<{ ok: boolean; url?: string; error?: string }> {
  return postAppsScript<{ ok: boolean; url?: string; error?: string }>(webAppUrl, {
    action: 'uploadCover',
    articleId: params.articleId,
    fileName: params.fileName,
    mimeType: params.mimeType,
    base64Data: params.base64Data,
    isPrimary: params.isPrimary,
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

export async function triggerScriptPublish(
  webAppUrl: string
): Promise<PublishScriptResponse> {
  return postAppsScript<PublishScriptResponse>(webAppUrl, { action: 'publish' });
}
