export type NavSection = 'overview' | 'queue' | 'article' | 'platforms' | 'guide' | 'connection';

export type ArticleStatus =
  | 'Новая'
  | 'Ждёт обложку'
  | 'Нужна проверка'
  | 'К публикации'
  | 'Опубликовано';

export type ShieldIconType = 'padlock' | 'handshake' | 'family' | 'magnifying glass';

export type PlatformLang = 'RU' | 'EN';
export type PlatformMode = 'API' | 'Вручную';
export type PlatformDeliveryStatus = 'Ожидает' | 'Опубликовано' | 'Ошибка';

export interface PlatformConfig {
  id: string;
  name: string;
  url: string;
  lang: PlatformLang;
  mode: PlatformMode;
  format: string;
  enabled: boolean;
  apiConnected: boolean;
}

export type CoverAspectRatio = '16:9' | '1:1' | '4:5';

export type CoverTargetChannel =
  | 'auto'
  | 'Google Blogger'
  | 'Dev.to'
  | 'Telegraph'
  | 'Discord'
  | 'Bluesky'
  | 'Facebook'
  | 'Mastodon'
  | 'Tumblr';

export interface UploadedCoverImage {
  id: string;
  name: string;
  dataUrl: string;
  driveUrl?: string;
  isPrimary: boolean;
  addedAt: string;
  aspectRatio?: CoverAspectRatio;
  hasText?: boolean;
  targetChannel?: CoverTargetChannel;
}

export interface CoverPrompts {
  prompt_16_9: string;
  prompt_1_1: string;
  prompt_4_5: string;
  prompt_youtube_16_9?: string;
  prompt_text_free_16_9: string;
}

export interface PlatformAdaptation {
  platformId: string;
  text: string;
  deliveryStatus: PlatformDeliveryStatus;
  publishedAt?: string;
  postUrl?: string;
  error?: string;
}

export interface DistributionRecord {
  articleId: string;
  platformId: string;
  platformName?: string;
  status: PlatformDeliveryStatus;
  postUrl?: string;
  error?: string;
  publishedAt?: string;
}

export interface SeoGeoData {
  primaryQueryRu: string;
  primaryQueryEn: string;
  tldr: string;
  faq: string;
  altDescriptions: string;
}

export interface ComplianceChecks {
  noSpam: boolean;
  honestHeadline: boolean;
  noPersonalData: boolean;
  uniqueText: boolean;
}

export interface ArticleItem {
  id: string;
  date: string; // YYYY-MM-DD
  topic: string;
  thesis: string;
  targetUrl: string;
  status: ArticleStatus;
  headline: string;
  coverText: string;
  shieldText: string;
  shieldIcon: ShieldIconType;
  masterArticleRu: string;
  hasGeneratedText?: boolean;
  coverUrl?: string;
  rubric?: string;
  category?: string;
  hook?: string;
  headlineEn?: string;
  prompts: CoverPrompts;
  platformCoverPrompts?: Record<string, string>;
  images: UploadedCoverImage[];
  adaptations: Record<string, PlatformAdaptation>;
  seoGeo?: SeoGeoData;
  complianceChecks?: ComplianceChecks;
}

export interface AgentPrompts {
  author: string;
  editorArtDirector: string;
  adapterRuEn: string;
}

export interface DailySeedingStat {
  date: string; // YYYY-MM-DD
  label: string; // DD.MM
  apiCount: number;
  manualCount: number;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface PipelineState {
  articles: ArticleItem[];
  platforms: PlatformConfig[];
  agentPrompts: AgentPrompts;
  dailyHistory: DailySeedingStat[];
  selectedArticleId: string;
  monthlyBaselineArticles: number;
}
