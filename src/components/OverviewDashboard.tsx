import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  ExternalLink,
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  Plus,
  RotateCcw,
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
  DailySeedingStat,
  DistributionRecord,
  PlatformConfig,
  PlatformLang,
} from '../types/pipeline';
import { CoverUploaderPanel } from './CoverUploaderPanel';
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
  onPublishApi: (articleId: string) => void;
  onRefreshStatuses: (options?: { silentSuccess?: boolean }) => void;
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
  issueOfDay,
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
  onPublishApi,
  onRefreshStatuses,
  onOpenArticle,
  onOpenQueue,
  onOpenPlatforms,
  onOpenConnection,
  onClearData,
  onRestoreDemoData,
}: OverviewDashboardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedCoverArticleId, setSelectedCoverArticleId] = useState<string>('');
  const chartFontSize = Math.round(12 * fontScale);

  const defaultCoverArticle =
    articles.find((a) => a.status === 'Ждёт обложку') || issueOfDay || articles[0];
  const activeCoverArticle =
    articles.find((a) => a.id === selectedCoverArticleId) || defaultCoverArticle;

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

  const primaryCover =
    issueOfDay?.images.find((img) => img.isPrimary) || issueOfDay?.images[0] || null;

  return (
    <div className="space-y-6">
      {/* Top Action Bar for Overview */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#52575C]">
          {articles.length === 0
            ? 'Рабочая база очищена — добавьте первую реальную тему или верните пример.'
            : `Выпусков в очереди и работе: ${articles.length} · Активных площадок: ${enabledPlatforms.length}`}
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

      {/* 4 KPI Cards in a row */}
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

      {/* Prominent Bulk Cover Uploader right below KPI cards */}
      {activeCoverArticle && (
        <>
          <CoverUploaderPanel
            variant="dashboard"
            article={activeCoverArticle}
            articles={articles}
            onSelectArticle={(id) => {
              setSelectedCoverArticleId(id);
              if (hasWebAppUrl) {
                onRefreshStatuses({ silentSuccess: true });
              }
            }}
            uploadingImageIds={uploadingImageIds}
            uploadErrors={uploadErrors}
            hasWebAppUrl={hasWebAppUrl}
            isPublishingApi={isPublishingApi}
            lastPublishReport={lastPublishReport}
            onUploadImages={onUploadImages}
            onSetPrimaryImage={onSetPrimaryImage}
            onRemoveImage={onRemoveImage}
            onPublishApi={onPublishApi}
            onOpenConnection={onOpenConnection}
          />

          <ReleaseDistributionPanel
            article={activeCoverArticle}
            platforms={platforms}
            distributionRecords={distributionRecords}
            isRefreshing={isSyncingSheet}
            hasWebAppUrl={hasWebAppUrl}
            onRefreshStatuses={() => onRefreshStatuses()}
          />
        </>
      )}

      {/* 2 Blocks in a row: ~65% Chart Left, ~35% Issue of the Day Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-start gap-2.5">
              <BarChart3 className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-ui-lg font-semibold text-[#16181A]">
                  <span className="font-mono text-[#9A6F1D] mr-1.5">01.</span>
                  Посев по дням (API / автопост)
                </h2>
                <p className="text-xs text-[#52575C] mt-0.5">
                  Динамика автоматических публикаций по API за последние 7 дней
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#52575C]">7 дней</span>
          </div>

          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height={270}>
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

        {/* Issue of the Day */}
        <div className="lg:col-span-4 bg-[#FCFBFA] border border-[#E2DDD4] rounded-[12px] p-5 flex flex-col justify-between">
          {issueOfDay ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="text-ui-lg font-semibold text-[#16181A] inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
                    <span>
                      <span className="font-mono text-[#9A6F1D] mr-1">02.</span>
                      Выпуск дня
                    </span>
                  </h2>
                  <StatusLabel status={issueOfDay.status} />
                </div>

                <div className="aspect-video w-full rounded-[10px] overflow-hidden border border-[#E2DDD4] bg-[#141619] mb-3.5">
                  {primaryCover ? (
                    <img
                      src={primaryCover.dataUrl}
                      alt={issueOfDay.headline}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#8B9299] gap-2 p-4 text-center">
                      <ImageIcon className="w-7 h-7" aria-hidden="true" />
                      <span className="text-xs">Обложка не загружена (0/6)</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-[#52575C] font-mono tabular-nums mb-1.5">
                  <span className="text-[#9A6F1D] font-medium">{issueOfDay.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{issueOfDay.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>Картинок: {issueOfDay.images.length}/6</span>
                </div>

                <h3 className="text-ui-lg font-semibold text-[#16181A] leading-snug line-clamp-2">
                  {issueOfDay.headline}
                </h3>

                <p className="mt-1.5 text-xs text-[#52575C] line-clamp-2">{issueOfDay.topic}</p>
              </div>

              <button
                type="button"
                onClick={() => onOpenArticle(issueOfDay.id)}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Перейти в карточку</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </>
          ) : (
            <div className="h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="text-ui-lg font-semibold text-[#16181A] inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
                    <span>
                      <span className="font-mono text-[#9A6F1D] mr-1">02.</span>
                      Выпуск дня
                    </span>
                  </h2>
                </div>
                <div className="py-10 px-4 border border-dashed border-[#D5CFC5] rounded-[10px] bg-[#FFFFFF] text-center">
                  <p className="text-sm font-medium text-[#16181A]">Список выпусков пуст</p>
                  <p className="text-xs text-[#52575C] mt-1.5 leading-relaxed">
                    Добавьте первую реальную тему статьи в очереди или восстановите тестовые
                    данные для примера.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={onOpenQueue}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 text-[#C89B3C]" aria-hidden="true" />
                  <span>Добавить первую тему</span>
                </button>
                <button
                  type="button"
                  onClick={onRestoreDemoData}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
                  <span>Вернуть демо-данные</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Platform Status Table */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-2.5">
            <Layers className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">03.</span>
                Состояние площадок
              </h2>
              <p className="text-xs text-[#52575C]">
                Каналы дистрибуции ({globalLangFilter === 'Все' ? 'RU и EN' : globalLangFilter}):{' '}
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
                    <td className="py-2.5 px-4 font-mono text-xs text-[#52575C]">{platform.lang}</td>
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
