import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Send,
  Star,
  Upload,
} from 'lucide-react';
import type {
  ArticleItem,
  CoverAspectRatio,
  CoverTargetChannel,
  UploadedCoverImage,
} from '../types/pipeline';
import { evaluateComplianceRisk, getResolvedComplianceChecks } from '../utils/checks';
import {
  COVER_ASPECT_RATIOS,
  COVER_TARGET_CHANNEL_OPTIONS,
  getCoverAspectRatio,
  getCoverHasText,
  getCoverPlatformHint,
  getCoverTargetChannel,
} from '../utils/coverMeta';
import { StatusLabel } from './StatusLabel';

interface CoverUploaderPanelProps {
  variant: 'dashboard' | 'editor';
  article: ArticleItem;
  articles?: ArticleItem[];
  onSelectArticle?: (articleId: string) => void;
  uploadingImageIds: Record<string, boolean>;
  uploadErrors: Record<string, string>;
  hasWebAppUrl: boolean;
  isPublishingApi: boolean;
  lastPublishReport?: { ok: boolean; text: string } | null;
  onUploadImages: (articleId: string, files: File[]) => void;
  onSetPrimaryImage: (articleId: string, imageId: string) => Promise<void>;
  onRemoveImage: (articleId: string, imageId: string) => void;
  onUpdateImageMeta?: (
    articleId: string,
    imageId: string,
    patch: {
      aspectRatio?: CoverAspectRatio;
      hasText?: boolean;
      targetChannel?: CoverTargetChannel;
    }
  ) => void;
  onAutoDistributeCovers?: (articleId: string) => void;
  onPublishApi: (articleId: string) => void;
  onOpenConnection?: () => void;
  hidePublishFooter?: boolean;
  hideArticleSelect?: boolean;
}

export function CoverUploaderPanel({
  variant,
  article,
  articles,
  onSelectArticle,
  uploadingImageIds,
  uploadErrors,
  hasWebAppUrl,
  isPublishingApi,
  lastPublishReport,
  onUploadImages,
  onSetPrimaryImage,
  onRemoveImage,
  onUpdateImageMeta,
  onAutoDistributeCovers,
  onPublishApi,
  onOpenConnection,
  hidePublishFooter = false,
  hideArticleSelect = false,
}: CoverUploaderPanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const orderedImages: UploadedCoverImage[] = [...article.images].sort((a, b) =>
    a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1
  );

  const hasCover = article.images.length > 0;
  const compliance = evaluateComplianceRisk(article, getResolvedComplianceChecks(article));
  const publishDisabled = !hasCover || compliance.isBlocked || isPublishingApi;

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      onUploadImages(article.id, files);
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      onUploadImages(article.id, files);
    }
    e.target.value = '';
  };

  return (
    <section
      className={`border border-[#E2DDD4] rounded-[12px] p-5 ${
        variant === 'dashboard' ? 'bg-[#FFFFFF]' : 'bg-[#FCFBFA]'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-start gap-2.5 min-w-0">
          <ImageIcon className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-ui-lg font-semibold text-[#16181A]">
              {variant === 'editor' ? (
                <>
                  <span className="font-mono text-[#9A6F1D] mr-1.5">04.</span>
                  Готовые обложки и визуалы
                </>
              ) : (
                <>
                  <span className="font-mono text-[#9A6F1D] mr-1.5">ШАГ 3 ·</span>
                  Загрузить обложки (1–8 шт.)
                </>
              )}
            </h2>
            <p className="text-xs text-[#52575C] mt-0.5">
              {variant === 'dashboard'
                ? 'Перетащите файлы, выберите «★ Главная» и дождитесь «✓ 100% — Сохранено на Google Диск»'
                : 'Загрузите до 8 файлов — первая выбранная картинка станет главной'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {variant === 'dashboard' &&
            !hideArticleSelect &&
            articles &&
            articles.length > 0 &&
            onSelectArticle && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="dashboard-cover-article-select"
                className="text-xs font-medium text-[#52575C] whitespace-nowrap"
              >
                Выпуск:
              </label>
              <select
                id="dashboard-cover-article-select"
                value={article.id}
                onChange={(e) => onSelectArticle(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium bg-[#FCFBFA] border border-[#D5CFC5] rounded-lg text-[#16181A] max-w-[300px] sm:max-w-[360px] truncate focus:outline-none focus:border-[#181A1D]"
              >
                {articles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} · {item.status} · {item.headline}
                  </option>
                ))}
              </select>
            </div>
          )}

          {onAutoDistributeCovers && article.images.length > 0 && (
            <button
              type="button"
              onClick={() => onAutoDistributeCovers(article.id)}
              title="Автоматически распределить загруженные обложки по 8 площадкам без повторов"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] border border-[#3D4248] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>✨ Автораспределить по площадкам</span>
            </button>
          )}

          <StatusLabel status={article.status} />

          <span className="text-xs font-mono tabular-nums font-semibold text-[#9A6F1D]">
            {article.images.length}/8
          </span>
        </div>
      </div>

      {/* Prominent Drag-and-Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`min-h-[160px] flex flex-col items-center justify-center border-2 border-dashed rounded-[12px] p-6 text-center transition-colors ${
          isDragging
            ? 'border-[#C89B3C] bg-[#C89B3C]/10'
            : 'border-[#D5CFC5] bg-[#FCFBFA] hover:border-[#C89B3C]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileInput}
          className="hidden"
        />
        <div className="w-11 h-11 rounded-full bg-[#FFFFFF] border border-[#E2DDD4] flex items-center justify-center mb-3">
          <Upload className="w-5 h-5 text-[#9A6F1D]" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-[#16181A]">
          Перетащите сюда до 8 картинок (PNG, JPG, WebP) — по одной на каждую площадку
        </p>
        <p className="text-xs text-[#52575C] mt-1">
          Первая загруженная картинка автоматически станет главной обложкой выпуска
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
        >
          <ImageIcon className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
          <span>Выбрать файлы (до 8 шт.)</span>
        </button>
      </div>

      {/* Orange warning hint when /exec URL is not configured */}
      {!hasWebAppUrl && (
        <div
          role="alert"
          className="mt-3 px-3.5 py-2.5 rounded-lg bg-[#C89B3C]/14 border border-[#C89B3C]/65 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A6F1D] font-medium"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Сначала укажите ссылку /exec в разделе «Подключение»</span>
          </span>
          {onOpenConnection && (
            <button
              type="button"
              onClick={onOpenConnection}
              className="px-2.5 py-1 text-ui-2xs font-semibold rounded-md bg-[#181A1D] text-[#FFFFFF] hover:bg-[#2B2F35] transition-colors whitespace-nowrap"
            >
              Открыть Подключение
            </button>
          )}
        </div>
      )}

      {/* Thumbnails Grid */}
      <div className="mt-5 pt-4 border-t border-[#E5E2DC]">
        {article.images.length === 0 ? (
          <div className="py-4 text-center">
            <p className="text-xs font-medium text-[#52575C]">
              Обложки ещё не загружены. После первой картинки статус автоматически сменится на «К публикации».
            </p>
          </div>
        ) : (
          <div
            className={
              variant === 'dashboard'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5'
                : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
            }
          >
            {orderedImages.map((img, idx) => {
              const isUploadingThis = Boolean(uploadingImageIds[img.id]);
              const imageError = uploadErrors[img.id];
              const isOnDrive = Boolean(img.driveUrl);
              const aspectRatio = getCoverAspectRatio(img);
              const hasText = getCoverHasText(img);
              const targetChannel = getCoverTargetChannel(img);
              const platformHint = getCoverPlatformHint(aspectRatio, hasText);

              return (
                <div
                  key={img.id}
                  className={`rounded-[10px] border overflow-hidden bg-[#FFFFFF] flex flex-col justify-between min-w-0 ${
                    imageError
                      ? 'border-[#B42318]/60'
                      : img.isPrimary
                        ? 'border-[#C89B3C]'
                        : 'border-[#E2DDD4]'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`relative bg-[#141619] overflow-hidden ${
                        variant === 'dashboard' ? 'h-32' : 'aspect-video'
                      }`}
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums bg-[#141619]/80 text-[#FFFFFF]">
                        #{idx + 1}
                      </span>
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold tabular-nums bg-[#141619]/85 border border-[#C89B3C]/60 text-[#C89B3C]">
                        {aspectRatio}
                      </span>
                    </div>

                    <div className="p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5 min-w-0">
                        <p
                          className="text-[11px] font-medium text-[#16181A] truncate min-w-0"
                          title={img.name}
                        >
                          {img.name}
                        </p>
                        {img.isPrimary && (
                          <span className="text-[10px] font-semibold text-[#9A6F1D] whitespace-nowrap shrink-0">
                            ★ Главная
                          </span>
                        )}
                      </div>

                      {/* Ratio select + text toggle */}
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <label className="sr-only" htmlFor={`cover-ratio-${img.id}`}>
                          Формат обложки {img.name}
                        </label>
                        <select
                          id={`cover-ratio-${img.id}`}
                          value={aspectRatio}
                          onChange={(e) =>
                            onUpdateImageMeta?.(article.id, img.id, {
                              aspectRatio: e.target.value as CoverAspectRatio,
                            })
                          }
                          title="Формат обложки (определён автоматически по пропорциям)"
                          className="px-1.5 py-0.5 text-[10px] font-mono font-semibold tabular-nums bg-[#F6F4EF] border border-[#D5CFC5] rounded text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                        >
                          {COVER_ASPECT_RATIOS.map((ratioOpt) => (
                            <option key={ratioOpt} value={ratioOpt}>
                              {ratioOpt}
                            </option>
                          ))}
                        </select>

                        <div
                          role="group"
                          aria-label="Вариант текста на обложке"
                          className="inline-flex items-center rounded border border-[#D5CFC5] bg-[#F6F4EF] p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateImageMeta?.(article.id, img.id, { hasText: true })
                            }
                            className={`px-1.5 py-0.5 text-[10px] font-medium rounded-sm transition-colors whitespace-nowrap ${
                              hasText
                                ? 'bg-[#181A1D] text-[#FFFFFF]'
                                : 'text-[#52575C] hover:text-[#16181A]'
                            }`}
                          >
                            С текстом
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateImageMeta?.(article.id, img.id, { hasText: false })
                            }
                            className={`px-1.5 py-0.5 text-[10px] font-medium rounded-sm transition-colors whitespace-nowrap ${
                              !hasText
                                ? 'bg-[#181A1D] text-[#FFFFFF]'
                                : 'text-[#52575C] hover:text-[#16181A]'
                            }`}
                          >
                            Без текста
                          </button>
                        </div>
                      </div>

                      {/* Target platform select */}
                      <div className="space-y-0.5">
                        <label
                          htmlFor={`cover-channel-${img.id}`}
                          className="block text-[10px] font-medium text-[#52575C]"
                        >
                          Площадка
                        </label>
                        <select
                          id={`cover-channel-${img.id}`}
                          value={targetChannel}
                          onChange={(e) =>
                            onUpdateImageMeta?.(article.id, img.id, {
                              targetChannel: e.target.value as CoverTargetChannel,
                            })
                          }
                          className="w-full px-1.5 py-1 text-[11px] font-medium bg-[#FCFBFA] border border-[#D5CFC5] rounded text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                        >
                          {COVER_TARGET_CHANNEL_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Platform routing hint */}
                      <p className="text-[10px] leading-tight text-[#52575C] bg-[#FCFBFA] border border-[#E5E2DC] rounded px-1.5 py-1 truncate" title={platformHint}>
                        {platformHint}
                      </p>

                      {isUploadingThis ? (
                        <div className="space-y-1 pt-0.5">
                          <div className="w-full h-1 rounded-full bg-[#E5E2DC] overflow-hidden">
                            <div className="h-full w-2/3 rounded-full bg-[#C89B3C] animate-pulse" />
                          </div>
                          <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9A6F1D]">
                            <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
                            <span>Загружается на Google Диск...</span>
                          </div>
                        </div>
                      ) : imageError ? (
                        <div className="space-y-1 pt-0.5">
                          <div className="w-full h-1 rounded-full bg-[#B42318]" />
                          <div
                            className="text-[10px] font-semibold text-[#B42318] leading-snug break-words"
                            title={imageError}
                          >
                            Ошибка: {imageError}
                          </div>
                        </div>
                      ) : isOnDrive ? (
                        <div className="space-y-1 pt-0.5">
                          <div className="w-full h-1 rounded-full bg-[#047857]" />
                          <a
                            href={img.driveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-between gap-1 px-2 py-1 rounded text-[10px] font-semibold bg-[#047857]/12 text-[#047857] border border-[#047857]/35 hover:bg-[#047857]/18 transition-colors"
                          >
                            <span className="leading-tight truncate">✓ 100% — Сохранено на Google Диск</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          </a>
                        </div>
                      ) : (
                        <span className="inline-flex items-center text-[10px] text-[#52575C]">
                          {hasWebAppUrl ? 'Ожидает отправки' : 'Не отправлено (нет /exec)'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="px-2 pb-2 pt-1.5 border-t border-[#E5E2DC] flex items-center justify-between gap-1">
                    <button
                      type="button"
                      disabled={isUploadingThis}
                      onClick={() => void onSetPrimaryImage(article.id, img.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1 px-1.5 py-1 text-[10px] font-medium rounded border transition-colors whitespace-nowrap disabled:opacity-50 ${
                        img.isPrimary
                          ? 'bg-[#181A1D] text-[#C89B3C] border-[#181A1D]'
                          : 'bg-[#FFFFFF] text-[#16181A] border-[#D5CFC5] hover:bg-[#F6F4EF]'
                      }`}
                    >
                      <Star className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>★ Главная</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveImage(article.id, img.id)}
                      title="Удалить из карточки"
                      className="inline-flex items-center justify-center gap-1 px-1.5 py-1 text-[10px] font-medium text-[#B42318] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#B42318]/10 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>✕ Удалить</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Publish Action */}
      {!hidePublishFooter && (
        <>
          <div className="mt-4 pt-4 border-t border-[#E5E2DC] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#52575C]">
              {!hasCover ? (
                <span className="inline-flex items-center gap-1.5 text-[#9A6F1D] font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Сначала загрузите обложку</span>
                </span>
              ) : compliance.isBlocked ? (
                <span className="inline-flex items-center gap-1.5 text-[#9A6F1D] font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Блок Анти-бан: риск {compliance.score}/10 (нужно ≤ 3)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#047857] font-medium">
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Обложка готова — выпуск можно публиковать по API</span>
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={publishDisabled}
              onClick={() => onPublishApi(article.id)}
              title={
                !hasCover
                  ? 'Сначала загрузите обложку'
                  : compliance.isBlocked
                    ? `Автопубликация заблокирована: риск Анти-бан ${compliance.score}/10`
                    : 'Опубликовать выпуск через API'
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              {isPublishingApi ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C89B3C]" aria-hidden="true" />
              ) : (
                <Send className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
              )}
              <span>{isPublishingApi ? 'Публикация...' : 'Опубликовать выпуск (API)'}</span>
            </button>
          </div>

          {lastPublishReport && (
            <div
              role={lastPublishReport.ok ? 'status' : 'alert'}
              className={`mt-3 px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-start gap-2 ${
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
        </>
      )}
    </section>
  );
}
