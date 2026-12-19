import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Handshake,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Palette,
  RefreshCw,
  ScanSearch,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Type,
  Upload,
  Users,
} from 'lucide-react';
import type {
  ArticleItem,
  ComplianceChecks,
  PlatformConfig,
  PlatformLang,
  SeoGeoData,
  ShieldIconType,
  UploadedCoverImage,
} from '../types/pipeline';
import {
  analyzeAiTraces,
  evaluateComplianceRisk,
  getResolvedComplianceChecks,
  getResolvedSeoGeo,
} from '../utils/checks';
import { copyToClipboard } from '../utils/clipboard';
import { StatusLabel } from './StatusLabel';

interface ArticleEditorViewProps {
  article: ArticleItem;
  articles: ArticleItem[];
  platforms: PlatformConfig[];
  globalLangFilter: 'Все' | PlatformLang;
  isGeneratingIssue: boolean;
  isGeneratingNext: boolean;
  isAdaptingWithAi: boolean;
  isPublishingApi: boolean;
  uploadingImageIds: Record<string, boolean>;
  hasWebAppUrl: boolean;
  isSheetConnected: boolean;
  onSelectArticle: (id: string) => void;
  onUpdateArticle: (articleId: string, updater: (prev: ArticleItem) => ArticleItem) => void;
  onUploadImages: (articleId: string, files: File[]) => void;
  onSetPrimaryImage: (articleId: string, imageId: string) => Promise<void>;
  onResliceAdaptations: (articleId: string) => void;
  onAiAdaptPlatforms: (articleId: string) => Promise<void>;
  onAiRegenerateIssue: (articleId: string) => Promise<void>;
  onGenerateNext: () => Promise<void>;
  onRunApiSeeding: (articleId: string) => void;
  onPublishSinglePlatform: (articleId: string, platformId: string) => void;
  onNotify: (type: 'success' | 'warning' | 'error' | 'info', message: string) => void;
}

type AdaptationFilter = 'Все' | 'RU' | 'EN' | 'API' | 'Вручную';
type PromptMode = 'with_text' | 'text_free';

const SHIELD_ICONS: { value: ShieldIconType; label: string; Icon: typeof Lock }[] = [
  { value: 'padlock', label: 'Замок', Icon: Lock },
  { value: 'handshake', label: 'Рукопожатие', Icon: Handshake },
  { value: 'family', label: 'Семья', Icon: Users },
  { value: 'magnifying glass', label: 'Лупа', Icon: Search },
];

const ADAPTATION_FILTERS: AdaptationFilter[] = ['Все', 'RU', 'EN', 'API', 'Вручную'];

export function ArticleEditorView({
  article,
  articles,
  platforms,
  globalLangFilter,
  isGeneratingIssue,
  isGeneratingNext,
  isAdaptingWithAi,
  isPublishingApi,
  uploadingImageIds,
  hasWebAppUrl,
  isSheetConnected,
  onSelectArticle,
  onUpdateArticle,
  onUploadImages,
  onSetPrimaryImage,
  onResliceAdaptations,
  onAiAdaptPlatforms,
  onAiRegenerateIssue,
  onGenerateNext,
  onRunApiSeeding,
  onPublishSinglePlatform,
  onNotify,
}: ArticleEditorViewProps) {
  const [promptMode, setPromptMode] = useState<PromptMode>('with_text');
  const [adaptationFilter, setAdaptationFilter] = useState<AdaptationFilter>(globalLangFilter);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showHumanizer, setShowHumanizer] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAdaptationFilter(globalLangFilter);
  }, [globalLangFilter]);

  useEffect(() => {
    setShowHumanizer(false);
  }, [article.id]);

  const enabledPlatforms = platforms.filter((p) => p.enabled);

  const filteredPlatforms = enabledPlatforms.filter((p) => {
    if (adaptationFilter === 'Все') return true;
    if (adaptationFilter === 'RU' || adaptationFilter === 'EN') return p.lang === adaptationFilter;
    return p.mode === adaptationFilter;
  });

  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
      onNotify('success', `${label} скопировано в буфер обмена`);
    } else {
      onNotify('error', 'Не удалось скопировать текст. Выделите и скопируйте вручную.');
    }
  };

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

  const setPrimaryImage = (imageId: string) => {
    void onSetPrimaryImage(article.id, imageId);
  };

  const removeImage = (imageId: string) => {
    onUpdateArticle(article.id, (prev) => {
      const remaining = prev.images.filter((img) => img.id !== imageId);
      if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
        remaining[0] = { ...remaining[0], isPrimary: true };
      }
      const nextStatus =
        remaining.length === 0 && prev.status === 'К публикации' ? 'Ждёт обложку' : prev.status;
      return {
        ...prev,
        status: nextStatus,
        images: remaining,
      };
    });
    onNotify('info', 'Изображение удалено');
  };

  const orderedImages: UploadedCoverImage[] = [...article.images].sort((a, b) =>
    a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1
  );

  const headlineLength = article.headline.length;
  const wordCount = article.masterArticleRu
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const textFree11 = `${article.prompts.prompt_text_free_16_9} 1:1 square framing, centered focal subject, completely text-free, no letters, no logos, no watermarks.`;
  const textFree45 = `${article.prompts.prompt_text_free_16_9} 4:5 vertical poster framing, strong vertical depth, completely text-free, no letters, no logos, no watermarks.`;

  const promptSlots =
    promptMode === 'with_text'
      ? [
          {
            key: '16_9',
            label: '16:9 (главная обложка)',
            value: article.prompts.prompt_16_9,
            editableField: 'prompt_16_9' as const,
          },
          {
            key: '1_1',
            label: '1:1 (квадрат для соцсетей)',
            value: article.prompts.prompt_1_1,
            editableField: 'prompt_1_1' as const,
          },
          {
            key: '4_5',
            label: '4:5 (вертикальный постер/иллюстрация)',
            value: article.prompts.prompt_4_5,
            editableField: 'prompt_4_5' as const,
          },
        ]
      : [
          {
            key: 'tf_16_9',
            label: '16:9 (универсальный без текста)',
            value: article.prompts.prompt_text_free_16_9,
            editableField: 'prompt_text_free_16_9' as const,
          },
          {
            key: 'tf_1_1',
            label: '1:1 (универсальный без текста)',
            value: textFree11,
            editableField: null,
          },
          {
            key: 'tf_4_5',
            label: '4:5 (универсальный без текста)',
            value: textFree45,
            editableField: null,
          },
        ];

  const apiPendingCount = enabledPlatforms.filter(
    (p) =>
      p.mode === 'API' && article.adaptations[p.id]?.deliveryStatus !== 'Опубликовано'
  ).length;

  const seoGeo = getResolvedSeoGeo(article);
  const complianceChecks = getResolvedComplianceChecks(article);
  const compliance = evaluateComplianceRisk(article, complianceChecks);
  const humanizerReport = analyzeAiTraces(article.masterArticleRu);

  const updateSeoGeoField = (field: keyof SeoGeoData, value: string) => {
    onUpdateArticle(article.id, (prev) => ({
      ...prev,
      seoGeo: {
        ...getResolvedSeoGeo(prev),
        [field]: value,
      },
    }));
  };

  const toggleComplianceCheck = (field: keyof ComplianceChecks) => {
    onUpdateArticle(article.id, (prev) => {
      const current = getResolvedComplianceChecks(prev);
      return {
        ...prev,
        complianceChecks: {
          ...current,
          [field]: !current[field],
        },
      };
    });
  };

  const allSeoText = [
    `Главный НЧ/СЧ-запрос (RU): ${seoGeo.primaryQueryRu}`,
    `Главный запрос (EN): ${seoGeo.primaryQueryEn}`,
    `\nTL;DR:\n${seoGeo.tldr}`,
    `\nFAQ:\n${seoGeo.faq}`,
    `\nAlt-описания:\n${seoGeo.altDescriptions}`,
  ].join('\n');

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <label htmlFor="article-selector" className="text-xs font-medium text-[#52575C] whitespace-nowrap">
              Выпуск:
            </label>
            <select
              id="article-selector"
              value={article.id}
              onChange={(e) => onSelectArticle(e.target.value)}
              className="px-3 py-1.5 text-sm font-medium bg-[#FCFBFA] border border-[#D5CFC5] rounded-lg text-[#16181A] max-w-[380px] truncate focus:outline-none focus:border-[#181A1D]"
            >
              {articles.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} · {item.headline}
                </option>
              ))}
            </select>
          </div>

          <StatusLabel status={article.status} />

          <span className="text-xs font-mono tabular-nums text-[#52575C]">
            {article.date}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isGeneratingIssue}
            onClick={() => onAiRegenerateIssue(article.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {isGeneratingIssue ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A6F1D]" aria-hidden="true" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
            )}
            <span>ИИ-обвязка (Gemini)</span>
          </button>

          <button
            type="button"
            onClick={() => onResliceAdaptations(article.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
            <span>Перенарезать адаптации</span>
          </button>

          <button
            type="button"
            disabled={isAdaptingWithAi}
            onClick={() => onAiAdaptPlatforms(article.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {isAdaptingWithAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A6F1D]" aria-hidden="true" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
            )}
            <span>ИИ-нарезка RU/EN</span>
          </button>

          <button
            type="button"
            disabled={isGeneratingNext}
            onClick={() => void onGenerateNext()}
            title={
              isSheetConnected
                ? 'Отправить action: generate в Google Apps Script и обновить список'
                : 'Сгенерировать следующую статью локально (демо-режим)'
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {isGeneratingNext ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A6F1D]" aria-hidden="true" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
            )}
            <span>Сгенерировать следующую (ИИ)</span>
          </button>

          <button
            type="button"
            disabled={compliance.isBlocked || isPublishingApi}
            onClick={() => onRunApiSeeding(article.id)}
            title={
              compliance.isBlocked
                ? `Автопубликация заблокирована: риск Анти-бан ${compliance.score}/10 (нужно ≤ 3)`
                : isSheetConnected
                  ? 'Отправить action: publish (Blogger + Discord) в Google Apps Script'
                  : 'Отправить на активные API-площадки (демо-режим)'
            }
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              compliance.isBlocked
                ? 'bg-[#B45309]/12 text-[#9A6F1D] border border-[#C89B3C] cursor-not-allowed'
                : 'text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] disabled:opacity-50'
            }`}
          >
            {compliance.isBlocked ? (
              <AlertTriangle className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
            ) : isPublishingApi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C89B3C]" aria-hidden="true" />
            ) : (
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {compliance.isBlocked
                ? `Блок API · риск ${compliance.score}/10`
                : isPublishingApi
                  ? 'Публикация (API)...'
                  : `Запустить посев (API)${apiPendingCount > 0 ? ` · ${apiPendingCount}` : ''}`}
            </span>
          </button>
        </div>
      </div>

      {compliance.isBlocked && (
        <div
          role="alert"
          className="bg-[#C89B3C]/12 border border-[#C89B3C]/60 rounded-[10px] px-4 py-3 flex items-start gap-2.5 text-ui-sm text-[#16181A]"
        >
          <AlertTriangle className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="font-semibold">
              Автопубликация временно заблокирована (риск Анти-бан: {compliance.score}/10).
            </span>{' '}
            <span className="text-[#52575C]">
              Снизьте риск до 3 или ниже в блоке «05. Анти-бан (Compliance Check)» справа.
            </span>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Headlines, Master Article, Cover Prompts */}
        <div className="lg:col-span-7 space-y-6">
          {/* 01. Clickbait Headlines & Cover Text */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5">
            <div className="flex items-center gap-2 mb-4">
              <Type className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">01.</span>
                Кликбейтные заголовки и текст для обложки
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="field-headline"
                    className="text-xs font-medium text-[#52575C]"
                  >
                    Заголовок статьи (до 90 симв.)
                  </label>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      headlineLength > 90 ? 'text-[#B42318] font-semibold' : 'text-[#52575C]'
                    }`}
                  >
                    {headlineLength}/90
                  </span>
                </div>
                <input
                  id="field-headline"
                  type="text"
                  value={article.headline}
                  onChange={(e) =>
                    onUpdateArticle(article.id, (prev) => ({
                      ...prev,
                      headline: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm font-medium bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="field-cover-text"
                    className="block text-xs font-medium text-[#52575C] mb-1.5"
                  >
                    Ударный хук на обложку (2–4 слова с ! или ?!)
                  </label>
                  <input
                    id="field-cover-text"
                    type="text"
                    value={article.coverText}
                    onChange={(e) =>
                      onUpdateArticle(article.id, (prev) => ({
                        ...prev,
                        coverText: e.target.value.toUpperCase(),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-semibold bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-shield-text"
                    className="block text-xs font-medium text-[#52575C] mb-1.5"
                  >
                    Текст на щит-бейдж (2–4 слова)
                  </label>
                  <input
                    id="field-shield-text"
                    type="text"
                    value={article.shieldText}
                    onChange={(e) =>
                      onUpdateArticle(article.id, (prev) => ({
                        ...prev,
                        shieldText: e.target.value.toUpperCase(),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-semibold bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#52575C] mb-1.5">
                  Иконка щита
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SHIELD_ICONS.map(({ value, label, Icon }) => {
                    const selected = article.shieldIcon === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() =>
                          onUpdateArticle(article.id, (prev) => ({
                            ...prev,
                            shieldIcon: value,
                          }))
                        }
                        className={`inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          selected
                            ? 'border-[#181A1D] bg-[#181A1D] text-[#FFFFFF]'
                            : 'border-[#D5CFC5] bg-[#FFFFFF] text-[#52575C] hover:text-[#16181A] hover:bg-[#F6F4EF]'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            selected ? 'text-[#C89B3C]' : 'text-[#9A6F1D]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 02. Master Article RU */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
                <h2 className="text-ui-lg font-semibold text-[#16181A]">
                  <span className="font-mono text-[#9A6F1D] mr-1.5">02.</span>
                  Мастер-статья (RU)
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#52575C]">
                  <span>{wordCount} слов</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.masterArticleRu.length} симв.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHumanizer((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    showHumanizer
                      ? 'bg-[#181A1D] text-[#FFFFFF] border-[#181A1D]'
                      : 'bg-[#FFFFFF] text-[#16181A] border-[#D5CFC5] hover:bg-[#F6F4EF]'
                  }`}
                >
                  <ScanSearch
                    className={`w-3.5 h-3.5 ${
                      showHumanizer ? 'text-[#C89B3C]' : 'text-[#9A6F1D]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Проверить на следы ИИ</span>
                </button>
              </div>
            </div>

            <textarea
              rows={10}
              value={article.masterArticleRu}
              onChange={(e) =>
                onUpdateArticle(article.id, (prev) => ({
                  ...prev,
                  masterArticleRu: e.target.value,
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
            />

            {/* Humanizer Local Report */}
            {showHumanizer && (
              <div className="mt-4 p-4 rounded-[10px] bg-[#FCFBFA] border border-[#E2DDD4] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E5E2DC]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#16181A]">
                      Humanizer · локальная проверка
                    </span>
                    {humanizerReport.isClean ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-ui-2xs font-medium rounded-full bg-[#047857]/10 text-[#047857] border border-[#047857]/25">
                        <Check className="w-3 h-3" aria-hidden="true" />
                        Чистый живой текст
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-ui-2xs font-medium rounded-full bg-[#C89B3C]/15 text-[#9A6F1D] border border-[#C89B3C]/45">
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        {humanizerReport.totalHits > 0
                          ? `Стоп-фраз: ${humanizerReport.totalHits}`
                          : 'Проверьте длинные тире'}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#52575C]">
                    Длинных тире «—»:{' '}
                    <span
                      className={
                        humanizerReport.emDashCount > 5
                          ? 'text-[#9A6F1D] font-semibold'
                          : 'text-[#16181A] font-medium'
                      }
                    >
                      {humanizerReport.emDashCount}
                    </span>
                  </div>
                </div>

                {humanizerReport.matches.length > 0 ? (
                  <>
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-[#52575C]">
                        Фразы на замену:
                      </p>
                      <ul className="space-y-1.5">
                        {humanizerReport.matches.map((item) => (
                          <li
                            key={item.phrase}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-xs bg-[#FFFFFF] border border-[#E5E2DC] rounded-md px-2.5 py-1.5"
                          >
                            <span className="font-medium text-[#16181A]">
                              «{item.phrase}»{' '}
                              <span className="font-mono tabular-nums text-[#9A6F1D]">
                                ×{item.count}
                              </span>
                            </span>
                            <span className="text-[#52575C]">{item.suggestion}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-[#E5E2DC]">
                      <p className="text-xs font-medium text-[#52575C] mb-1.5">
                        Подсветка в тексте:
                      </p>
                      <div className="max-h-48 overflow-y-auto p-3 rounded-lg bg-[#FFFFFF] border border-[#E2DDD4] text-xs leading-relaxed text-[#16181A] whitespace-pre-wrap">
                        {humanizerReport.segments.map((seg, idx) =>
                          seg.matched ? (
                            <mark
                              key={idx}
                              title={seg.suggestion}
                              className="bg-[#C89B3C]/30 text-[#16181A] font-semibold rounded px-0.5"
                            >
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={idx}>{seg.text}</span>
                          )
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[#52575C] leading-relaxed">
                    Типичные ИИ-штампы («в современном мире», «стоит отметить», «является ключевым»,
                    «комплексное решение», «delve», «seamless», «game-changer» и др.) не найдены.
                    {humanizerReport.emDashCount > 5 &&
                      ' При этом длинных тире «—» больше 5 — часть можно заменить запятыми или короткими предложениями.'}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* 03. 3 Cover Prompts */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-start gap-2.5">
                <Palette className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="text-ui-lg font-semibold text-[#16181A]">
                    <span className="font-mono text-[#9A6F1D] mr-1.5">03.</span>
                    Промпты для генерации обложек (3 формата)
                  </h2>
                  <p className="text-xs text-[#52575C] mt-0.5">
                    Высококонтрастный гранж-стиль ZION.CITY для ChatGPT / AI Studio
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#E5E2DC] rounded-full">
                <button
                  type="button"
                  onClick={() => setPromptMode('with_text')}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${
                    promptMode === 'with_text'
                      ? 'bg-[#181A1D] text-[#FFFFFF]'
                      : 'text-[#52575C] hover:text-[#16181A]'
                  }`}
                >
                  С текстом (RU/EN)
                </button>
                <button
                  type="button"
                  onClick={() => setPromptMode('text_free')}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${
                    promptMode === 'text_free'
                      ? 'bg-[#181A1D] text-[#FFFFFF]'
                      : 'text-[#52575C] hover:text-[#16181A]'
                  }`}
                >
                  Без текста (универсальный)
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#E5E2DC]">
              {promptSlots.map((slot, idx) => (
                <div key={slot.key} className={idx === 0 ? 'pb-4' : 'py-4 last:pb-0'}>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-[#16181A]">{slot.label}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`prompt-${slot.key}`, slot.value, `Промпт ${slot.label}`)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-md transition-colors whitespace-nowrap"
                    >
                      {copiedKey === `prompt-${slot.key}` ? (
                        <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
                      )}
                      <span>{copiedKey === `prompt-${slot.key}` ? 'Скопировано' : 'Копировать'}</span>
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    value={slot.value}
                    readOnly={!slot.editableField}
                    onChange={(e) => {
                      if (!slot.editableField) return;
                      const field = slot.editableField;
                      const nextValue = e.target.value;
                      onUpdateArticle(article.id, (prev) => ({
                        ...prev,
                        prompts: {
                          ...prev.prompts,
                          [field]: nextValue,
                        },
                      }));
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono leading-relaxed border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D] ${
                      slot.editableField ? 'bg-[#FCFBFA]' : 'bg-[#F6F4EF]'
                    }`}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: 04. Uploader, 05. Anti-ban, 06. SEO / GEO */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#FCFBFA] border border-[#E2DDD4] rounded-[12px] p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-start gap-2.5">
                <ImageIcon className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="text-ui-lg font-semibold text-[#16181A]">
                    <span className="font-mono text-[#9A6F1D] mr-1.5">04.</span>
                    Готовые обложки и визуалы
                  </h2>
                  <p className="text-xs text-[#52575C] mt-0.5">
                    Загрузите 3–5 файлов — они распределятся по площадкам
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#9A6F1D]">
                {article.images.length}/5
              </span>
            </div>

            {/* Prominent Always-Visible Drag-and-Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`min-h-[180px] flex flex-col items-center justify-center border-2 border-dashed rounded-[12px] p-6 text-center transition-colors ${
                isDragging
                  ? 'border-[#C89B3C] bg-[#C89B3C]/10'
                  : 'border-[#D5CFC5] bg-[#FCFBFA] hover:border-[#C89B3C]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileInput}
                className="hidden"
              />
              <div className="w-11 h-11 rounded-full bg-[#FFFFFF] border border-[#E2DDD4] flex items-center justify-center mb-3">
                <Upload className="w-5 h-5 text-[#9A6F1D]" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-[#16181A]">
                Перетащите обложки сюда (до 5 файлов)
              </p>
              <p className="text-xs text-[#52575C] mt-1 max-w-xs leading-relaxed">
                PNG, JPG или WebP — первая выбранная картинка станет главной обложкой
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
                <span>Выбрать файлы с компьютера</span>
              </button>
            </div>

            {!hasWebAppUrl && (
              <p className="mt-3 px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DDD4] text-ui-2xs text-[#52575C] leading-relaxed">
                Подключите URL Apps Script в разделе «Площадки и агенты», чтобы сохранять файлы на Google Диск.
              </p>
            )}

            {/* Uploaded Thumbnails Grid */}
            <div className="mt-5 pt-4 border-t border-[#E5E2DC]">
              {article.images.length === 0 ? (
                <div className="py-5 text-center">
                  <p className="text-xs font-medium text-[#52575C]">
                    Обложки ещё не загружены. После первой картинки статус сменится на «К публикации».
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {orderedImages.map((img, idx) => {
                    const isUploadingThis = Boolean(uploadingImageIds[img.id]);
                    const isOnDrive = Boolean(img.driveUrl);

                    return (
                      <div
                        key={img.id}
                        className={`rounded-[10px] border overflow-hidden bg-[#FFFFFF] flex flex-col justify-between ${
                          img.isPrimary ? 'border-[#C89B3C]' : 'border-[#E2DDD4]'
                        }`}
                      >
                        <div>
                          <div className="relative aspect-video bg-[#141619] overflow-hidden">
                            <img
                              src={img.dataUrl}
                              alt={img.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-ui-2xs font-mono tabular-nums bg-[#141619]/80 text-[#FFFFFF]">
                              #{idx + 1}
                            </span>
                            {img.isPrimary && (
                              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-ui-2xs font-semibold bg-[#181A1D]/90 text-[#C89B3C]">
                                ★ Главная
                              </span>
                            )}
                          </div>

                          <div className="p-2.5 space-y-1.5">
                            <p className="text-xs font-medium text-[#16181A] truncate" title={img.name}>
                              {img.name}
                            </p>

                            {isUploadingThis ? (
                              <div className="inline-flex items-center gap-1.5 text-ui-2xs font-medium text-[#9A6F1D]">
                                <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
                                <span>Загрузка на Google Диск...</span>
                              </div>
                            ) : isOnDrive ? (
                              <a
                                href={img.driveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-ui-2xs font-medium bg-[#047857]/10 text-[#047857] border border-[#047857]/25 hover:bg-[#047857]/15"
                              >
                                <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>На Диске</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="inline-flex items-center text-ui-2xs text-[#52575C]">
                                Локальное превью
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="px-2.5 pb-2.5 pt-2 border-t border-[#E5E2DC] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={isUploadingThis}
                            onClick={() => setPrimaryImage(img.id)}
                            className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-ui-2xs font-medium rounded-md border transition-colors whitespace-nowrap disabled:opacity-50 ${
                              img.isPrimary
                                ? 'bg-[#181A1D] text-[#C89B3C] border-[#181A1D]'
                                : 'bg-[#FFFFFF] text-[#16181A] border-[#D5CFC5] hover:bg-[#F6F4EF]'
                            }`}
                          >
                            <Star className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>★ Главная</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeImage(img.id)}
                            aria-label={`Удалить ${img.name}`}
                            title="Удалить из карточки"
                            className="inline-flex items-center justify-center w-7 h-7 text-xs font-semibold text-[#B42318] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#B42318]/10 rounded-md transition-colors shrink-0"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* 05. Anti-ban (Compliance Check) */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5E2DC]">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    compliance.level === 'high'
                      ? 'text-[#B42318]'
                      : compliance.level === 'medium'
                        ? 'text-[#9A6F1D]'
                        : 'text-[#047857]'
                  }`}
                  aria-hidden="true"
                />
                <h2 className="text-ui-lg font-semibold text-[#16181A] truncate">
                  <span className="font-mono text-[#9A6F1D] mr-1.5">05.</span>
                  Анти-бан (Compliance Check)
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-mono tabular-nums font-semibold rounded-full border shrink-0 ${
                  compliance.level === 'high'
                    ? 'bg-[#B42318]/10 text-[#B42318] border-[#B42318]/30'
                    : compliance.level === 'medium'
                      ? 'bg-[#C89B3C]/15 text-[#9A6F1D] border-[#C89B3C]/50'
                      : 'bg-[#047857]/10 text-[#047857] border-[#047857]/25'
                }`}
              >
                Риск {compliance.score}/10
              </span>
            </div>

            {/* Risk Scale Bar */}
            <div className="space-y-1.5">
              <div className="h-2 w-full rounded-full bg-[#E5E2DC] overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    compliance.level === 'high'
                      ? 'bg-[#B42318]'
                      : compliance.level === 'medium'
                        ? 'bg-[#C89B3C]'
                        : 'bg-[#047857]'
                  }`}
                  style={{ width: `${Math.max(6, compliance.score * 10)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-ui-2xs text-[#52575C]">
                <span>0–3: Можно публиковать</span>
                <span>4–10: Блок автопостинга</span>
              </div>
            </div>

            {/* 4-item Checklist */}
            <div className="space-y-2">
              {(
                [
                  {
                    key: 'noSpam',
                    label: 'Нет спама и навязчивых триггеров',
                    autoOk: compliance.autoSignals.noSpam,
                  },
                  {
                    key: 'honestHeadline',
                    label: 'Честный заголовок без обмана и перебора знаков',
                    autoOk: compliance.autoSignals.honestHeadline,
                  },
                  {
                    key: 'noPersonalData',
                    label: 'Нет реальных ПДн, телефонов и карт',
                    autoOk: compliance.autoSignals.noPersonalData,
                  },
                  {
                    key: 'uniqueText',
                    label: 'Уникальность и достаточный объём текста',
                    autoOk: compliance.autoSignals.uniqueText,
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-start justify-between gap-2.5 p-2 rounded-lg bg-[#FCFBFA] border border-[#E5E2DC] hover:border-[#D5CFC5] cursor-pointer"
                >
                  <span className="flex items-start gap-2 text-xs text-[#16181A]">
                    <input
                      type="checkbox"
                      checked={complianceChecks[item.key]}
                      onChange={() => toggleComplianceCheck(item.key)}
                      className="mt-0.5 w-3.5 h-3.5 accent-[#181A1D] rounded border-[#D5CFC5]"
                    />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`text-ui-2xs font-mono shrink-0 ${
                      item.autoOk ? 'text-[#047857]' : 'text-[#B42318]'
                    }`}
                  >
                    {item.autoOk ? 'OK' : '!'}
                  </span>
                </label>
              ))}
            </div>

            {compliance.isBlocked ? (
              <div className="p-3 rounded-lg bg-[#C89B3C]/12 border border-[#C89B3C]/55 text-xs text-[#16181A] space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-[#9A6F1D]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Кнопка автопубликации заблокирована (риск &gt; 3)</span>
                </div>
                <ul className="list-disc pl-4 text-[#52575C] space-y-0.5">
                  {compliance.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-[#047857] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Проверка пройдена — автопостинг по API разрешён</span>
              </p>
            )}
          </section>

          {/* 06. SEO / GEO Optimization */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E2DC]">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-[#9A6F1D] shrink-0" aria-hidden="true" />
                <h2 className="text-ui-lg font-semibold text-[#16181A] truncate">
                  <span className="font-mono text-[#9A6F1D] mr-1.5">06.</span>
                  SEO / GEO оптимизация
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('seo-all', allSeoText, 'Весь блок SEO / GEO')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-md transition-colors whitespace-nowrap"
              >
                {copiedKey === 'seo-all' ? (
                  <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3 text-[#9A6F1D]" aria-hidden="true" />
                )}
                <span>{copiedKey === 'seo-all' ? 'Скопировано' : 'Всё'}</span>
              </button>
            </div>

            {(
              [
                {
                  key: 'primaryQueryRu' as const,
                  label: 'Главный НЧ/СЧ-запрос (RU)',
                  multiline: false,
                  rows: 1,
                },
                {
                  key: 'primaryQueryEn' as const,
                  label: 'Главный запрос (EN)',
                  multiline: false,
                  rows: 1,
                },
                {
                  key: 'tldr' as const,
                  label: 'Короткий ответ для ИИ-поисковиков (TL;DR)',
                  multiline: true,
                  rows: 3,
                },
                {
                  key: 'faq' as const,
                  label: 'Блок FAQ (3–4 вопроса-ответа)',
                  multiline: true,
                  rows: 5,
                },
                {
                  key: 'altDescriptions' as const,
                  label: 'Alt-описания для обложек',
                  multiline: true,
                  rows: 3,
                },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor={`seo-${field.key}`}
                    className="text-xs font-medium text-[#52575C]"
                  >
                    {field.label}
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(`seo-${field.key}`, seoGeo[field.key], field.label)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-ui-2xs font-medium text-[#16181A] bg-[#FCFBFA] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded transition-colors whitespace-nowrap"
                  >
                    {copiedKey === `seo-${field.key}` ? (
                      <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#9A6F1D]" aria-hidden="true" />
                    )}
                    <span>{copiedKey === `seo-${field.key}` ? 'OK' : 'Копировать'}</span>
                  </button>
                </div>
                {field.multiline ? (
                  <textarea
                    id={`seo-${field.key}`}
                    rows={field.rows}
                    value={seoGeo[field.key]}
                    onChange={(e) => updateSeoGeoField(field.key, e.target.value)}
                    className="w-full px-3 py-2 text-xs leading-relaxed bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                  />
                ) : (
                  <input
                    id={`seo-${field.key}`}
                    type="text"
                    value={seoGeo[field.key]}
                    onChange={(e) => updateSeoGeoField(field.key, e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                  />
                )}
              </div>
            ))}
          </section>
        </div>
      </div>

      {/* 07. Bottom Wide Block: Platform Adaptations (RU / EN) */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-2.5">
            <Layers className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">07.</span>
                Адаптации под площадки (RU / EN)
              </h2>
              <p className="text-xs text-[#52575C] mt-0.5">
                Показаны включённые площадки ({filteredPlatforms.length} из {enabledPlatforms.length}).
                Картинки привязаны по кругу из загруженных файлов.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E5E2DC] rounded-full">
            {ADAPTATION_FILTERS.map((f) => {
              const active = adaptationFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAdaptationFilter(f)}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#181A1D] text-[#FFFFFF]'
                      : 'text-[#52575C] hover:text-[#16181A]'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        {filteredPlatforms.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#52575C]">
              Нет активных площадок для фильтра «{adaptationFilter}».
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredPlatforms.map((platform, idx) => {
              const adaptation = article.adaptations[platform.id] || {
                platformId: platform.id,
                text: '',
                deliveryStatus: 'Ожидает' as const,
              };
              const boundImage =
                orderedImages.length > 0 ? orderedImages[idx % orderedImages.length] : null;
              const isPublished = adaptation.deliveryStatus === 'Опубликовано';

              return (
                <article
                  key={platform.id}
                  className="border border-[#E2DDD4] rounded-[10px] p-4 flex flex-col justify-between bg-[#FCFBFA]"
                >
                  <div>
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-semibold text-[#16181A] truncate">
                            {platform.name}
                          </h3>
                          <a
                            href={platform.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Открыть ${platform.name} в новой вкладке`}
                            className="text-[#52575C] hover:text-[#9A6F1D] shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#52575C] mt-0.5">
                          <span className="font-mono text-[#9A6F1D] font-medium">{platform.lang}</span>
                          <span aria-hidden="true">·</span>
                          <span>{platform.mode}</span>
                        </div>
                      </div>

                      <StatusLabel status={adaptation.deliveryStatus} />
                    </div>

                    {/* Bound Thumbnail Preview */}
                    <div className="flex items-center gap-3 mb-3 pb-3 border-b border-[#E5E2DC]">
                      <div className="w-20 aspect-video rounded-md overflow-hidden border border-[#E2DDD4] bg-[#141619] shrink-0">
                        {boundImage ? (
                          <img
                            src={boundImage.dataUrl}
                            alt={`${platform.name} preview`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8B9299]">
                            <ImageIcon className="w-4 h-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 text-xs text-[#52575C]">
                        <p className="font-medium text-[#16181A] truncate">
                          {boundImage ? boundImage.name : 'Изображение не привязано'}
                        </p>
                        <p className="truncate">{platform.format}</p>
                      </div>
                    </div>

                    {/* Editable Text with UTM */}
                    <textarea
                      rows={6}
                      value={adaptation.text}
                      onChange={(e) => {
                        const nextText = e.target.value;
                        onUpdateArticle(article.id, (prev) => ({
                          ...prev,
                          adaptations: {
                            ...prev.adaptations,
                            [platform.id]: {
                              ...adaptation,
                              text: nextText,
                            },
                          },
                        }));
                      }}
                      className="w-full px-3 py-2 text-xs leading-relaxed bg-[#FFFFFF] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
                    />
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-3 pt-3 border-t border-[#E5E2DC] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `adapt-${platform.id}`,
                          adaptation.text,
                          `Текст для ${platform.name}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-md transition-colors whitespace-nowrap"
                    >
                      {copiedKey === `adapt-${platform.id}` ? (
                        <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
                      )}
                      <span>
                        {copiedKey === `adapt-${platform.id}` ? 'Скопировано' : 'Копировать текст'}
                      </span>
                    </button>

                    {platform.mode === 'API' ? (
                      <button
                        type="button"
                        disabled={compliance.isBlocked}
                        title={
                          compliance.isBlocked
                            ? `Заблокировано: риск Анти-бан ${compliance.score}/10`
                            : undefined
                        }
                        onClick={() => onPublishSinglePlatform(article.id, platform.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          compliance.isBlocked
                            ? 'text-[#9A6F1D] bg-[#C89B3C]/12 border border-[#C89B3C]/60 cursor-not-allowed'
                            : isPublished
                              ? 'text-[#047857] bg-[#047857]/10 border border-[#047857]/25 hover:bg-[#047857]/15'
                              : 'text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35]'
                        }`}
                      >
                        {compliance.isBlocked ? (
                          <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Send className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>
                          {compliance.isBlocked
                            ? 'Блок риска'
                            : isPublished
                              ? 'Повторить API'
                              : 'Отправить сейчас'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPublishSinglePlatform(article.id, platform.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          isPublished
                            ? 'text-[#047857] border-[#047857]/30 bg-[#047857]/10 hover:bg-[#047857]/15'
                            : 'text-[#9A6F1D] border-[#D5CFC5] bg-[#FFFFFF] hover:bg-[#F6F4EF]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isPublished ? 'Отмечено ✓' : 'Отметить вручную'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
