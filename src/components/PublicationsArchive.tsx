import { useState } from 'react';
import { Archive, CheckCircle2, ExternalLink, Image as ImageIcon } from 'lucide-react';
import type {
  ArticleItem,
  DistributionRecord,
  PlatformConfig,
  PlatformDeliveryStatus,
} from '../types/pipeline';
import { extractReleaseNumber, formatRussianDate } from '../utils/appsScript';

interface PublicationsArchiveProps {
  articles: ArticleItem[];
  platforms: PlatformConfig[];
  distributionRecords: DistributionRecord[];
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function resolveCoverThumbnailUrl(article: ArticleItem): string | null {
  const primary = article.images.find((img) => img.isPrimary) || article.images[0];
  const candidate =
    article.coverUrl?.trim() ||
    primary?.driveUrl?.trim() ||
    primary?.dataUrl?.trim() ||
    '';
  if (!candidate) return null;

  // Convert standard Google Drive /file/d/<ID>/view links to a thumbnail URL for <img> display
  const driveFileMatch = candidate.match(
    /https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/
  );
  if (driveFileMatch) {
    return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w400`;
  }
  const driveOpenMatch = candidate.match(
    /https?:\/\/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/
  );
  if (driveOpenMatch) {
    return `https://drive.google.com/thumbnail?id=${driveOpenMatch[1]}&sz=w400`;
  }

  return candidate;
}

function ArchiveThumbnail({ article }: { article: ArticleItem }) {
  const [failed, setFailed] = useState(false);
  const src = resolveCoverThumbnailUrl(article);

  if (!src || failed) {
    return (
      <div className="w-24 sm:w-28 aspect-video rounded-lg bg-[#F6F4EF] border border-[#E2DDD4] flex items-center justify-center shrink-0 text-[#8B9299]">
        <ImageIcon className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="w-24 sm:w-28 aspect-video rounded-lg overflow-hidden bg-[#141619] border border-[#E2DDD4] shrink-0">
      <img
        src={src}
        alt={`Обложка выпуска ${article.id}`}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </div>
  );
}

export function PublicationsArchive({
  articles,
  platforms,
  distributionRecords,
}: PublicationsArchiveProps) {
  const apiPlatforms = platforms.filter((p) => p.enabled && p.mode === 'API');
  const totalChannels = Math.max(apiPlatforms.length, 8);

  const archivedItems = articles
    .map((article) => {
      const articleKey = article.id.trim().toLowerCase();
      const latestByPlatform = new Map<string, DistributionRecord>();
      for (const record of distributionRecords) {
        if (record.articleId.trim().toLowerCase() === articleKey) {
          latestByPlatform.set(record.platformId, record);
        }
      }

      const channels = apiPlatforms.map((platform) => {
        const dist = latestByPlatform.get(platform.id);
        const adaptation = article.adaptations[platform.id];
        const status: PlatformDeliveryStatus =
          dist?.status || adaptation?.deliveryStatus || 'Ожидает';
        const rawUrl = dist?.postUrl || adaptation?.postUrl;
        return {
          platform,
          status,
          postUrl: isSafeHttpUrl(rawUrl) ? rawUrl : undefined,
        };
      });

      const publishedCount = channels.filter((c) => c.status === 'Опубликовано').length;
      const links = channels.filter((c) => Boolean(c.postUrl));

      return {
        article,
        publishedCount,
        links,
        num: extractReleaseNumber(article.id),
      };
    })
    .filter((item) => item.publishedCount === totalChannels)
    .sort((a, b) => b.num - a.num);

  if (archivedItems.length === 0) {
    return null;
  }

  return (
    <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E5E2DC]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Archive className="w-4 h-4 text-[#9A6F1D] shrink-0" aria-hidden="true" />
          <h2 className="text-ui-lg font-semibold text-[#16181A]">
            Архив публикаций ({totalChannels}/{totalChannels})
          </h2>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#52575C] whitespace-nowrap">
          Выпусков: {archivedItems.length}
        </span>
      </div>

      <div className="divide-y divide-[#E5E2DC]">
        {archivedItems.map(({ article, publishedCount, links }) => {
          const isAllPublished = publishedCount >= totalChannels;
          return (
            <div
              key={article.id}
              className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-start gap-4 hover:bg-[#FCFBFA] transition-colors"
            >
              <ArchiveThumbnail article={article} />

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#52575C]">
                    <span className="font-mono font-semibold text-[#9A6F1D] tabular-nums">
                      {article.id}
                    </span>
                    <span aria-hidden="true" className="text-[#D5CFC5]">
                      ·
                    </span>
                    <span>{formatRussianDate(article.date)}</span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-ui-2xs font-medium whitespace-nowrap shrink-0 ${
                      isAllPublished
                        ? 'bg-[#047857]/10 text-[#047857] border-[#047857]/25'
                        : 'bg-[#C89B3C]/12 text-[#9A6F1D] border-[#C89B3C]/45'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>
                      Опубликовано: {publishedCount} из {totalChannels}
                    </span>
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-semibold text-[#16181A] leading-snug break-words">
                  {article.headline}
                </h3>

                {links.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {links.map(({ platform, postUrl }) => (
                      <a
                        key={platform.id}
                        href={postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#16181A] bg-[#F6F4EF] border border-[#D5CFC5] hover:border-[#C89B3C] hover:text-[#9A6F1D] rounded-md transition-colors whitespace-nowrap"
                      >
                        <span>{platform.name}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
