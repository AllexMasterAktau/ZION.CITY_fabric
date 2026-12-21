import { ExternalLink, Loader2, Share2 } from 'lucide-react';
import type {
  ArticleItem,
  DistributionRecord,
  PlatformConfig,
  PlatformDeliveryStatus,
} from '../types/pipeline';

interface ReleaseDistributionPanelProps {
  article: ArticleItem;
  platforms: PlatformConfig[];
  distributionRecords: DistributionRecord[];
  isRefreshing: boolean;
  hasWebAppUrl: boolean;
  onRefreshStatuses: () => void;
}

function isValidPostLink(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ReleaseDistributionPanel({
  article,
  platforms,
  distributionRecords,
  isRefreshing,
  hasWebAppUrl,
  onRefreshStatuses,
}: ReleaseDistributionPanelProps) {
  const apiPlatforms = platforms.filter((p) => p.enabled && p.mode === 'API');
  const articleKey = article.id.trim().toLowerCase();

  // Keep the latest distribution record per platform for the selected article
  const latestByPlatform = new Map<string, DistributionRecord>();
  for (const record of distributionRecords) {
    if (record.articleId.trim().toLowerCase() === articleKey) {
      latestByPlatform.set(record.platformId, record);
    }
  }

  const rows = apiPlatforms.map((platform) => {
    const dist = latestByPlatform.get(platform.id);
    const adaptation = article.adaptations[platform.id];

    const status: PlatformDeliveryStatus =
      dist?.status || adaptation?.deliveryStatus || 'Ожидает';
    const postUrl = dist?.postUrl || adaptation?.postUrl;
    const errorText = dist?.error || adaptation?.error;

    return {
      platform,
      status,
      postUrl: isValidPostLink(postUrl) ? postUrl : undefined,
      errorText,
    };
  });

  const totalCount = rows.length;
  const publishedCount = rows.filter((r) => r.status === 'Опубликовано').length;
  const errorCount = rows.filter((r) => r.status === 'Ошибка').length;
  const allPublished = totalCount > 0 && publishedCount === totalCount;

  return (
    <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E5E2DC]">
        <div className="flex items-start gap-2.5 min-w-0">
          <Share2 className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-ui-lg font-semibold text-[#16181A]">
              <span className="font-mono text-[#9A6F1D] mr-1.5">ШАГ 4 ·</span>
              Результат публикаций
            </h2>
            <p className="text-xs text-[#52575C] truncate max-w-[560px]">
              Итог публикаций выпуска{' '}
              <span className="font-mono font-medium text-[#16181A]">{article.id}</span> ·{' '}
              {article.headline}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium whitespace-nowrap ${
              allPublished
                ? 'bg-[#047857]/10 text-[#047857] border-[#047857]/25'
                : errorCount > 0
                  ? 'bg-[#B42318]/10 text-[#B42318] border-[#B42318]/30'
                  : publishedCount > 0
                    ? 'bg-[#C89B3C]/12 text-[#9A6F1D] border-[#C89B3C]/45'
                    : 'bg-[#F6F4EF] text-[#52575C] border-[#D5CFC5]'
            }`}
          >
            {publishedCount > 0
              ? `Опубликовано: ${publishedCount} из ${totalCount}`
              : `Опубликовано: 0 из ${totalCount} — нажмите Опубликовать выпуск (API)`}
          </span>

          <button
            type="button"
            disabled={isRefreshing || !hasWebAppUrl}
            onClick={onRefreshStatuses}
            title={
              hasWebAppUrl
                ? 'Загрузить актуальные статусы и ссылки из листа 3_Distribution'
                : 'Сначала укажите ссылку /exec в разделе «Подключение»'
            }
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
          >
            {isRefreshing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A6F1D]" aria-hidden="true" />
                <span>Обновляется...</span>
              </>
            ) : (
              <span>↻ Обновить статусы</span>
            )}
          </button>
        </div>
      </div>

      {/* Compact 8-Channel Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E2DC] bg-[#FCFBFA] text-xs font-medium text-[#52575C]">
              <th className="py-2 px-5">Площадка</th>
              <th className="py-2 px-4">Язык</th>
              <th className="py-2 px-4">Статус</th>
              <th className="py-2 px-5 text-right">Ссылка / результат</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2DC] text-ui-sm">
            {rows.map(({ platform, status, postUrl, errorText }) => (
              <tr key={platform.id} className="hover:bg-[#F6F4EF]/65 transition-colors">
                <td className="py-2 px-5 font-medium text-[#16181A] whitespace-nowrap">
                  {platform.name}
                </td>
                <td className="py-2 px-4 font-mono text-xs text-[#52575C] whitespace-nowrap">
                  {platform.lang}
                </td>
                <td className="py-2 px-4 whitespace-nowrap">
                  {status === 'Опубликовано' ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#047857]/25 bg-[#047857]/[0.08] text-ui-2xs font-medium text-[#047857]">
                      ✓ Опубликовано
                    </span>
                  ) : status === 'Ошибка' ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#B42318]/30 bg-[#B42318]/[0.08] text-ui-2xs font-medium text-[#B42318]">
                      ✕ Ошибка
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#C89B3C]/45 bg-[#C89B3C]/[0.12] text-ui-2xs font-medium text-[#9A6F1D]">
                      ⏳ Ждёт отправки
                    </span>
                  )}
                </td>
                <td className="py-2 px-5 text-right">
                  <div className="inline-flex flex-col items-end gap-1 max-w-[380px]">
                    {postUrl && (
                      <a
                        href={postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#16181A] bg-[#FCFBFA] border border-[#D5CFC5] hover:border-[#C89B3C] hover:text-[#9A6F1D] rounded-md transition-colors whitespace-nowrap"
                      >
                        <span>Открыть пост ↗</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                    {status === 'Ошибка' && errorText && (
                      <span
                        className="text-xs text-[#B42318] leading-snug break-words text-right"
                        title={errorText}
                      >
                        {errorText}
                      </span>
                    )}
                    {!postUrl && !(status === 'Ошибка' && errorText) && (
                      <span className="text-xs text-[#8B9299]">—</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
