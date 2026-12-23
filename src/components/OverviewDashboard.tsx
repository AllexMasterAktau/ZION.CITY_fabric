import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileSpreadsheet,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ArticleItem,
  CoverAspectRatio,
  CoverTargetChannel,
  DailySeedingStat,
  DistributionRecord,
  PlatformConfig,
  PlatformLang,
} from '../types/pipeline';
import {
  formatRussianDate,
  getPublishedChannelCount,
  pickMostRelevantRelease,
} from '../utils/appsScript';
import { evaluateComplianceRisk, getResolvedComplianceChecks } from '../utils/checks';
import { CoverPromptsPanel } from './CoverPromptsPanel';
import { CoverUploaderPanel } from './CoverUploaderPanel';
import { PublicationsArchive } from './PublicationsArchive';
import { ReleaseDistributionPanel } from './ReleaseDistributionPanel';
import { StatusLabel } from './StatusLabel';

interface OverviewDashboardProps {
  articles: ArticleItem[];
  platforms: PlatformConfig[];
  dailyHistory: DailySeedingStat[];
  monthlyBaselineArticles: number;
  issueOfDay?: ArticleItem;
  globalLangFilter: 'Все' | PlatformLang;
  fontScale: number;
  uploadingImageIds: Record<string, boolean>;
  uploadErrors: Record<string, string>;
  hasWebAppUrl: boolean;
  isPublishingApi: boolean;
  isSyncingSheet: boolean;
  distributionRecords: DistributionRecord[];
  lastPublishReport?: { ok: boolean; text: string } | null;
  onUploadImages: (articleId: string, files: File[]) => void;
  onSetPrimaryImage: (articleId: string, imageId: string) => Promise<void>;
  onRemoveImage: (articleId: string, imageId: string) => void;
  onUpdateImageMeta: (
    articleId: string,
    imageId: string,
    patch: {
      aspectRatio?: CoverAspectRatio;
      hasText?: boolean;
      targetChannel?: CoverTargetChannel;
    }
  ) => void;
  onAutoDistributeCovers: (articleId: string) => void;
  onPublishApi: (articleId: string) => void;
  onRefreshStatuses: (options?: { silentSuccess?: boolean }) => void;
  onUpdateArticle: (articleId: string, updater: (prev: ArticleItem) => ArticleItem) => void;
  onNotify: (type: 'success' | 'warning' | 'error' | 'info', message: string) => void;
  onOpenArticle: (articleId: string) => void;
  onOpenQueue: () => void;
  onOpenPlatforms: () => void;
  onOpenConnection: () => void;
  onClearData: () => void;
  onRestoreDemoData: () => void;
}

export function OverviewDashboard({
  articles,
  platforms,
  dailyHistory,
  monthlyBaselineArticles,
  globalLangFilter,
  fontScale,
  uploadingImageIds,
  uploadErrors,
  hasWebAppUrl,
  isPublishingApi,
  isSyncingSheet,
  distributionRecords,
  lastPublishReport,
  onUploadImages,
  onSetPrimaryImage,
  onRemoveImage,
  onUpdateImageMeta,
  onAutoDistributeCovers,
  onPublishApi,
  onRefreshStatuses,
  onUpdateArticle,
  onNotify,
  onOpenArticle,
  onOpenQueue,
  onOpenPlatforms,
  onOpenConnection,
  onClearData,
  onRestoreDemoData,
}: OverviewDashboardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedCoverArticleId, setSelectedCoverArticleId] = useState<string>('');
  const [releasePickerOpen, setReleasePickerOpen] = useState(false);
  const [manualUploadReleaseId, setManualUploadReleaseId] = useState<string>('');
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const releasePickerRef = useRef<HTMLDivElement>(null);
  const chartFontSize = Math.round(12 * fontScale);

  useEffect(() => {
    if (!releasePickerOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        releasePickerRef.current &&
        !releasePickerRef.current.contains(event.target as Node)
      ) {
        setReleasePickerOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setReleasePickerOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [releasePickerOpen]);

  // Automatically pick the most relevant release by 3-tier priority
  const defaultRelease = pickMostRelevantRelease(
    articles,
    platforms,
    distributionRecords
  );
  const activeRelease =
    (selectedCoverArticleId
      ? articles.find((a) => a.id === selectedCoverArticleId)
      : undefined) || defaultRelease;

  const hasCover = Boolean(activeRelease && activeRelease.images.length > 0);
  const compliance = activeRelease
    ? evaluateComplianceRisk(activeRelease, getResolvedComplianceChecks(activeRelease))
    : null;
  const publishDisabled =
    !activeRelease || !hasCover || Boolean(compliance?.isBlocked) || isPublishingApi;

  const scopedPlatforms =
    globalLangFilter === 'Все'
      ? platforms
      : platforms.filter((p) => p.lang === globalLangFilter);
  const enabledPlatforms = scopedPlatforms.filter((p) => p.enabled);
  const enabledApiCount = enabledPlatforms.filter((p) => p.mode === 'API').length;
  const enabledMap = new Map(platforms.filter((p) => p.enabled).map((p) => [p.id, p]));

  const articlesThisMonth = monthlyBaselineArticles + articles.length;

  let livePublishedPosts = 0;
  let apiTotalAttempted = 0;
  let apiSucceeded = 0;

  for (const article of articles) {
    for (const [pid, adaptation] of Object.entries(article.adaptations)) {
      const platform = enabledMap.get(pid);
      if (!platform) continue;
      if (globalLangFilter !== 'Все' && platform.lang !== globalLangFilter) continue;

      if (adaptation.deliveryStatus === 'Опубликовано') {
        livePublishedPosts += 1;
        apiSucceeded += 1;
        apiTotalAttempted += 1;
      } else if (adaptation.deliveryStatus === 'Ошибка') {
        apiTotalAttempted += 1;
      }
    }
  }

  const priorHistoryPosts = dailyHistory
    .slice(0, -1)
    .reduce((sum, day) => sum + day.apiCount, 0);
  const totalPublishedPosts = priorHistoryPosts + livePublishedPosts;

  const apiSuccessRate =
    apiTotalAttempted > 0
      ? Math.round((apiSucceeded / apiTotalAttempted) * 100)
      : articles.length === 0
        ? 0
        : 100;

  const handleSelectRelease = (id: string) => {
    setSelectedCoverArticleId(id);
    setReleasePickerOpen(false);
    setManualUploadReleaseId('');
    if (hasWebAppUrl) {
      onRefreshStatuses({ silentSuccess: true });
    }
  };

  const activeTotalChannels = Math.max(
    platforms.filter((p) => p.enabled && p.mode === 'API').length,
    8
  );
  const activePublishedCount = activeRelease
    ? getPublishedChannelCount(activeRelease, platforms, distributionRecords)
    : 0;
  const isActiveFullyPublished =
    Boolean(activeRelease) && activePublishedCount === activeTotalChannels;

  return (
    <div className="space-y-5">
      {/* Slim Top Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#52575C]">
          {articles.length === 0
            ? 'Очередь пуста — добавьте первую тему или синхронизируйтесь с Google Таблицей.'
            : `Выпусков: ${articles.length} · Активных площадок: ${enabledPlatforms.length}`}
        </p>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRestoreDemoData}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52575C] hover:text-[#9A6F1D] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Вернуть демо-данные</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:border-[#B42318] hover:text-[#B42318] rounded-lg transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Очистить данные</span>
          </button>
        </div>
      </div>

      {/* Main 4-Step Daily Pipeline */}
      {activeRelease ? (
        <div className="space-y-5">
          {/* ШАГ 1 · Выпуск дня */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E2DC]">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-[#9A6F1D] shrink-0" aria-hidden="true" />
                <h2 className="text-ui-lg font-semibold text-[#16181A]">
                  <span className="font-mono text-[#9A6F1D] mr-1.5">ШАГ 1 ·</span>
                  Выпуск дня
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <StatusLabel status={activeRelease.status} />

                <button
                  type="button"
                  disabled={isSyncingSheet || !hasWebAppUrl}
                  onClick={() => onRefreshStatuses()}
                  title={
                    hasWebAppUrl
                      ? 'Загрузить свежие статьи и статусы из Google Таблицы (GET /exec)'
                      : 'Сначала укажите ссылку /exec в разделе «Подключение»'
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#16181A] bg-[#FCFBFA] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
                >
                  {isSyncingSheet ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A6F1D]" aria-hidden="true" />
                      <span>Обновляется...</span>
                    </>
                  ) : (
                    <span>↻ Обновить из таблицы</span>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#52575C]">
                  <span className="font-mono font-semibold text-sm text-[#9A6F1D] tabular-nums">
                    {activeRelease.id}
                  </span>
                  <span aria-hidden="true" className="text-[#D5CFC5]">
                    ·
                  </span>
                  <span className="font-medium text-[#52575C]">
                    {formatRussianDate(activeRelease.date)}
                  </span>
                  <span aria-hidden="true" className="text-[#D5CFC5]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">
                    Обложек: {activeRelease.images.length}/8
                  </span>
                  <span aria-hidden="true" className="text-[#D5CFC5]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">
                    Опубликовано: {activePublishedCount}/{activeTotalChannels}
                  </span>
                </div>

                {articles.length > 1 && (
                  <div ref={releasePickerRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setReleasePickerOpen((prev) => !prev)}
                      aria-expanded={releasePickerOpen}
                      aria-haspopup="listbox"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#8B9299] hover:text-[#16181A] transition-colors whitespace-nowrap"
                    >
                      <span>Другой выпуск ▾</span>
                    </button>

                    {releasePickerOpen && (
                      <div
                        role="listbox"
                        aria-label="Выбрать другой выпуск"
                        className="absolute right-0 mt-1.5 w-[min(92vw,420px)] max-h-72 overflow-y-auto z-30 bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-1.5 shadow-lg space-y-0.5"
                      >
                        {articles.map((item) => {
                          const isSelected = item.id === activeRelease.id;
                          const count = getPublishedChannelCount(
                            item,
                            platforms,
                            distributionRecords
                          );
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleSelectRelease(item.id)}
                              className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                                isSelected
                                  ? 'bg-[#F6F4EF] border border-[#C89B3C]/50'
                                  : 'border border-transparent hover:bg-[#FCFBFA]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono font-semibold text-[#9A6F1D] shrink-0">
                                    {item.id}
                                  </span>
                                  <span className="text-[#52575C] truncate">
                                    {formatRussianDate(item.date)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono text-[11px] text-[#8B9299] tabular-nums">
                                    {count}/{activeTotalChannels}
                                  </span>
                                  <StatusLabel status={item.status} />
                                </div>
                              </div>
                              <p className="mt-1 text-xs font-medium text-[#16181A] line-clamp-1">
                                {item.headline}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex-1 min-w-0 text-lg sm:text-xl font-semibold text-[#16181A] leading-snug break-words">
                  {activeRelease.headline}
                </h3>

                <button
                  type="button"
                  onClick={() => onOpenArticle(activeRelease.id)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#16181A] bg-[#FCFBFA] border border-[#D5CFC5] hover:border-[#181A1D] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-full"
                >
                  <span>Посмотреть текст статьи →</span>
                </button>
              </div>
            </div>
          </section>

          {/* ШАГ 2 · Промпты для обложек (8 площадок: 1 RU + 7 EN) */}
          <CoverPromptsPanel
            article={activeRelease}
            onUpdateArticle={onUpdateArticle}
            onNotify={onNotify}
          />

          {/* ШАГ 3 · Загрузить обложки (1–8 шт.) */}
          {isActiveFullyPublished && manualUploadReleaseId !== activeRelease.id ? (
            <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <ImagePlus className="w-4 h-4 text-[#9A6F1D] shrink-0" aria-hidden="true" />
                  <h2 className="text-ui-lg font-semibold text-[#16181A]">
                    <span className="font-mono text-[#9A6F1D] mr-1.5">ШАГ 3 ·</span>
                    Загрузить обложки (1–8 шт.)
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setManualUploadReleaseId(activeRelease.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#52575C] hover:text-[#16181A] bg-[#FCFBFA] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Загрузить другие обложки</span>
                </button>
              </div>

              <div className="px-4 py-3.5 rounded-lg bg-[#047857]/[0.06] border border-[#047857]/25 flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#047857] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-sm text-[#047857] leading-relaxed">
                  ✓ Выпуск{' '}
                  <span className="font-mono font-semibold">{activeRelease.id}</span>{' '}
                  полностью опубликован ({activePublishedCount} из {activeTotalChannels}) —
                  обложка перенесена в архив публикаций. Зона загрузки готова к следующему
                  утреннему выпуску.
                </p>
              </div>
            </section>
          ) : (
            <div className="space-y-2">
              {isActiveFullyPublished && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setManualUploadReleaseId('')}
                    className="text-xs font-medium text-[#52575C] hover:text-[#16181A] transition-colors"
                  >
                    Скрыть загрузку
                  </button>
                </div>
              )}
              <CoverUploaderPanel
                variant="dashboard"
                article={activeRelease}
                uploadingImageIds={uploadingImageIds}
                uploadErrors={uploadErrors}
                hasWebAppUrl={hasWebAppUrl}
                isPublishingApi={isPublishingApi}
                lastPublishReport={lastPublishReport}
                onUploadImages={onUploadImages}
                onSetPrimaryImage={onSetPrimaryImage}
                onRemoveImage={onRemoveImage}
                onUpdateImageMeta={onUpdateImageMeta}
                onAutoDistributeCovers={onAutoDistributeCovers}
                onPublishApi={onPublishApi}
                onOpenConnection={onOpenConnection}
                hidePublishFooter
                hideArticleSelect
              />
            </div>
          )}

          {/* ШАГ 4 · Отправить в постинг */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-[#9A6F1D] shrink-0" aria-hidden="true" />
                <h2 className="text-ui-lg font-semibold text-[#16181A]">
                  <span className="font-mono text-[#9A6F1D] mr-1.5">ШАГ 4 ·</span>
                  Отправить в постинг
                </h2>
              </div>
              <p className="text-xs text-[#52575C]">
                Отправит сразу на все 8 площадок после загрузки обложки
              </p>
            </div>

            {!hasCover ? (
              <div className="px-3.5 py-2 rounded-lg bg-[#C89B3C]/12 border border-[#C89B3C]/50 text-xs font-medium text-[#9A6F1D] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Сначала загрузите хотя бы одну обложку в «ШАГ 3» выше</span>
              </div>
            ) : compliance?.isBlocked ? (
              <div className="px-3.5 py-2 rounded-lg bg-[#C89B3C]/12 border border-[#C89B3C]/50 text-xs font-medium text-[#9A6F1D] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Автопубликация заблокирована проверкой Анти-бан: риск {compliance.score}/10 (нужно ≤ 3)
                </span>
              </div>
            ) : (
              <div className="text-xs font-medium text-[#047857] flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Выпуск {activeRelease.id} готов к автоматической публикации</span>
              </div>
            )}

            <button
              type="button"
              disabled={publishDisabled}
              onClick={() => onPublishApi(activeRelease.id)}
              title={
                !hasCover
                  ? 'Сначала загрузите обложку'
                  : compliance?.isBlocked
                    ? `Автопубликация заблокирована: риск Анти-бан ${compliance.score}/10`
                    : 'Опубликовать выпуск через API сразу на все 8 площадок'
              }
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              {isPublishingApi ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C89B3C]" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4 text-[#C89B3C]" aria-hidden="true" />
              )}
              <span>{isPublishingApi ? 'Публикация на 8 площадок...' : 'Опубликовать выпуск (API)'}</span>
            </button>

            {lastPublishReport && (
              <div
                role={lastPublishReport.ok ? 'status' : 'alert'}
                className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-start gap-2 ${
                  lastPublishReport.ok
                    ? 'bg-[#047857]/8 border-[#047857]/25 text-[#047857]'
                    : 'bg-[#B42318]/8 border-[#B42318]/30 text-[#B42318]'
                }`}
              >
                {lastPublishReport.ok ? (
                  <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{lastPublishReport.text}</span>
              </div>
            )}
          </section>

          {/* ШАГ 5 · Результат публикаций */}
          <ReleaseDistributionPanel
            article={activeRelease}
            platforms={platforms}
            distributionRecords={distributionRecords}
            isRefreshing={isSyncingSheet}
            hasWebAppUrl={hasWebAppUrl}
            onRefreshStatuses={() => onRefreshStatuses()}
          />
        </div>
      ) : (
        <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-10 text-center space-y-4">
          <p className="text-base font-semibold text-[#16181A]">Список выпусков пуст</p>
          <p className="text-xs text-[#52575C] max-w-md mx-auto leading-relaxed">
            Добавьте первую тему в очереди, обновите данные из подключённой Google Таблицы или
            восстановите пример.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenQueue}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#C89B3C]" aria-hidden="true" />
              <span>Добавить первую тему</span>
            </button>
            {hasWebAppUrl && (
              <button
                type="button"
                disabled={isSyncingSheet}
                onClick={() => onRefreshStatuses()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>↻ Обновить из таблицы</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRestoreDemoData}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
              <span>Вернуть демо-данные</span>
            </button>
          </div>
        </section>
      )}

      {/* Publications Archive (auto-built from /exec articles + distribution) */}
      <PublicationsArchive
        articles={articles}
        platforms={platforms}
        distributionRecords={distributionRecords}
      />

      {/* Collapsible Secondary Section: Statistics, Chart & Platforms */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
        <button
          type="button"
          onClick={() => setAnalyticsOpen((prev) => !prev)}
          aria-expanded={analyticsOpen}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FCFBFA] transition-colors"
        >
          <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#16181A]">
            <BarChart3 className="w-4 h-4 text-[#9A6F1D] shrink-0" aria-hidden="true" />
            <span>Статистика и график</span>
          </span>
          <span className="inline-flex items-center gap-2 text-xs text-[#52575C] whitespace-nowrap">
            <span>{analyticsOpen ? 'Свернуть' : 'Развернуть'}</span>
            {analyticsOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {analyticsOpen && (
          <div className="p-5 pt-4 border-t border-[#E5E2DC] space-y-5 bg-[#FCFBFA]">
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-4">
                <p className="text-ui-sm font-medium text-[#52575C]">Статей за месяц</p>
                <p className="mt-2 text-2xl font-semibold text-[#16181A] font-mono tabular-nums">
                  {articlesThisMonth}
                </p>
                <p className="mt-1 text-xs text-[#52575C]">
                  В работе сейчас:{' '}
                  <span className="font-mono tabular-nums text-[#16181A]">{articles.length}</span>
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-4">
                <p className="text-ui-sm font-medium text-[#52575C]">Постов опубликовано</p>
                <p className="mt-2 text-2xl font-semibold text-[#16181A] font-mono tabular-nums">
                  {totalPublishedPosts}
                </p>
                <p className="mt-1 text-xs text-[#52575C]">
                  Активных площадок:{' '}
                  <span className="font-mono tabular-nums text-[#16181A]">
                    {enabledPlatforms.length}
                  </span>
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-4">
                <p className="text-ui-sm font-medium text-[#52575C]">Успех доставки API (%)</p>
                <p
                  className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
                    apiTotalAttempted > 0 ? 'text-[#047857]' : 'text-[#52575C]'
                  }`}
                >
                  {apiSuccessRate}%
                </p>
                <p className="mt-1 text-xs text-[#52575C]">
                  Доставлено:{' '}
                  <span className="font-mono tabular-nums text-[#16181A]">
                    {apiSucceeded}/{apiTotalAttempted || 0}
                  </span>
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-4">
                <p className="text-ui-sm font-medium text-[#52575C]">
                  Авто-каналов (API): {enabledApiCount}
                </p>
                <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#047857]">
                  {enabledApiCount}
                </p>
                <p className="mt-1 text-xs text-[#52575C]">100% автоматизация</p>
              </div>
            </div>

            {/* 7-day API Chart */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-ui-lg font-semibold text-[#16181A]">
                    Посев по дням (API / автопост)
                  </h3>
                  <p className="text-xs text-[#52575C] mt-0.5">
                    Динамика автоматических публикаций по API за последние 7 дней
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#52575C]">7 дней</span>
              </div>

              <div className="min-h-[250px] w-full">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={dailyHistory} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E2DC" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#52575C', fontSize: chartFontSize, fontFamily: 'IBM Plex Mono' }}
                      axisLine={{ stroke: '#E2DDD4' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#52575C', fontSize: chartFontSize, fontFamily: 'IBM Plex Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F6F4EF' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2DDD4',
                        borderRadius: '10px',
                        fontSize: `${chartFontSize}px`,
                        color: '#16181A',
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: `${chartFontSize}px`, paddingTop: '8px' }}
                      iconType="square"
                    />
                    <Bar
                      dataKey="apiCount"
                      name="API / автопост"
                      fill="#181A1D"
                      radius={[4, 4, 0, 0]}
                      barSize={26}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Compact Platform Status Table */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#E5E2DC]">
                <div className="flex items-start gap-2.5">
                  <Layers className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h3 className="text-ui-lg font-semibold text-[#16181A]">
                      Состояние площадок
                    </h3>
                    <p className="text-xs text-[#52575C]">
                      Активных площадок:{' '}
                      <span className="font-mono tabular-nums text-[#16181A]">
                        {enabledPlatforms.length}
                      </span>{' '}
                      из{' '}
                      <span className="font-mono tabular-nums text-[#16181A]">
                        {scopedPlatforms.length}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenPlatforms}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
                  <span>Настроить площадки</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E2DC] bg-[#FCFBFA] text-xs font-medium text-[#52575C]">
                      <th className="py-2.5 px-5">Площадка</th>
                      <th className="py-2.5 px-4">Язык</th>
                      <th className="py-2.5 px-4">Режим</th>
                      <th className="py-2.5 px-4">Формат</th>
                      <th className="py-2.5 px-5 text-right">Статус</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E2DC] text-ui-sm">
                    {scopedPlatforms.map((platform) => {
                      const statusText = !platform.enabled ? 'Выключен' : 'API OK';
                      return (
                        <tr
                          key={platform.id}
                          className={`hover:bg-[#F6F4EF]/70 transition-colors ${
                            !platform.enabled ? 'opacity-65' : ''
                          }`}
                        >
                          <td className="py-2.5 px-5 font-medium text-[#16181A]">
                            <a
                              href={platform.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 hover:text-[#9A6F1D] transition-colors"
                            >
                              <span>{platform.name}</span>
                              <ExternalLink className="w-3 h-3 text-[#52575C]" aria-hidden="true" />
                            </a>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-[#52575C]">
                            {platform.lang}
                          </td>
                          <td className="py-2.5 px-4 text-[#52575C]">
                            {platform.enabled ? platform.mode : 'Выключен'}
                          </td>
                          <td className="py-2.5 px-4 text-[#52575C]">{platform.format}</td>
                          <td className="py-2.5 px-5 text-right">
                            <StatusLabel status={statusText} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Custom Confirmation Modal (replaces browser confirm()) */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141619]/60"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-6"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#B42318]/10 border border-[#B42318]/25 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-[#B42318]" aria-hidden="true" />
              </div>
              <div>
                <h3 id="clear-modal-title" className="text-base font-semibold text-[#16181A]">
                  Очистить данные конвейера?
                </h3>
                <p className="mt-2 text-ui-sm leading-relaxed text-[#52575C]">
                  Вы уверены? Все тестовые статьи, загруженные обложки, адаптации и статистика на
                  графике будут удалены. Список 8 API-площадок и системные промпты агентов
                  сохранятся.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onClearData();
                }}
                className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#B42318] hover:bg-[#911B12] rounded-lg transition-colors whitespace-nowrap"
              >
                Да, очистить всё
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
