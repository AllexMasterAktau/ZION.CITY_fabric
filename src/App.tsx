import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  FileEdit,
  Globe,
  ListTodo,
  Menu,
  PlugZap,
  Plus,
  RotateCcw,
  Terminal,
  X,
} from 'lucide-react';
import { ArticleEditorView } from './components/ArticleEditorView';
import { ConnectionView } from './components/ConnectionView';
import { GuideView } from './components/GuideView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PlatformsAgentsView } from './components/PlatformsAgentsView';
import { QueueView } from './components/QueueView';
import { ToastContainer } from './components/ToastContainer';
import {
  createInitialPipelineState,
  createZeroDailyHistory,
} from './data/initialData';
import type {
  AgentPrompts,
  ArticleItem,
  CoverAspectRatio,
  CoverTargetChannel,
  DistributionRecord,
  NavSection,
  PipelineState,
  PlatformLang,
  ShieldIconType,
  ToastItem,
  UploadedCoverImage,
} from './types/pipeline';
import {
  buildAdaptationsForArticle,
  buildDeterministicCoverPrompts,
} from './utils/adaptations';
import {
  autoDistributeCoversToChannels,
  detectAspectRatioFromDataUrl,
  detectHasTextFromFileName,
  detectTargetChannelFromFileName,
  getCoverAspectRatio,
  getCoverHasText,
  getCoverTargetChannel,
} from './utils/coverMeta';
import {
  buildDefaultSeoGeo,
  DEFAULT_COMPLIANCE_CHECKS,
  evaluateComplianceRisk,
  getResolvedComplianceChecks,
} from './utils/checks';
import {
  fetchSheetArticles,
  isValidWebAppUrl,
  loadWebAppUrl,
  normalizeDistributionRecords,
  normalizeSheetArticles,
  pickMostRelevantRelease,
  saveWebAppUrl,
  stripDataUrlPrefix,
  triggerScriptGenerate,
  triggerScriptPublish,
  uploadCoverToDrive,
  type PublishCoverMapEntry,
} from './utils/appsScript';
import type { SheetConnectionStatus } from './components/PlatformsAgentsView';

const STORAGE_KEY = 'zion_city_pipeline_v1';
const FONT_STEP_STORAGE_KEY = 'zion_city_font_step_v1';
const FONT_SCALES: Record<number, number> = {
  [-3]: 0.78,
  [-2]: 0.85,
  [-1]: 0.92,
  [0]: 1,
  [1]: 1.12,
  [2]: 1.25,
  [3]: 1.4,
};

function loadFontStep(): number {
  try {
    const raw = window.localStorage.getItem(FONT_STEP_STORAGE_KEY);
    if (!raw) return 0;
    const n = Number(raw);
    if (Number.isInteger(n) && n >= -3 && n <= 3) return n;
  } catch {
    // Ignore storage errors
  }
  return 0;
}

const NAV_ITEMS: { id: NavSection; label: string; breadcrumb: string; Icon: typeof BarChart3 }[] = [
  {
    id: 'overview',
    label: 'Обзор и статистика',
    breadcrumb: 'Обзор конвейера',
    Icon: BarChart3,
  },
  {
    id: 'queue',
    label: 'Очередь тем',
    breadcrumb: 'Очередь тем',
    Icon: ListTodo,
  },
  {
    id: 'article',
    label: 'Карточка статьи',
    breadcrumb: 'Карточка статьи',
    Icon: FileEdit,
  },
  {
    id: 'platforms',
    label: 'Площадки и агенты',
    breadcrumb: 'Площадки и агенты',
    Icon: Globe,
  },
  {
    id: 'guide',
    label: 'Инструкция',
    breadcrumb: 'Инструкция',
    Icon: BookOpen,
  },
  {
    id: 'connection',
    label: 'Подключение',
    breadcrumb: 'Подключение',
    Icon: PlugZap,
  },
];

const LANG_OPTIONS: ('RU' | 'EN' | 'Все')[] = ['RU', 'EN', 'Все'];

const PLATFORM_SCHEMA_KEY = 'zion_city_platforms_v8_api';
const PROMPT_STYLE_SCHEMA_KEY = 'zion_city_prompts_v2_split_contrast';
const HUMAN_PROMPTS_SCHEMA_KEY = 'zion_city_agent_prompts_v3_human';

function loadSavedState(): PipelineState {
  const fallback = createInitialPipelineState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(PLATFORM_SCHEMA_KEY, '1');
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<PipelineState>;
    if (!Array.isArray(parsed.articles) || !Array.isArray(parsed.platforms)) {
      window.localStorage.setItem(PLATFORM_SCHEMA_KEY, '1');
      return fallback;
    }

    const isMigratedToV8Api = window.localStorage.getItem(PLATFORM_SCHEMA_KEY) === '1';
    const savedPlatformMap = new Map(
      parsed.platforms.map((p) => [p.id, p])
    );
    const validIds = new Set(fallback.platforms.map((p) => p.id));

    const cleanPlatforms = fallback.platforms.map((canonical) => {
      if (!isMigratedToV8Api) {
        return { ...canonical };
      }
      const saved = savedPlatformMap.get(canonical.id);
      if (!saved) return canonical;
      return {
        ...canonical,
        enabled: typeof saved.enabled === 'boolean' ? saved.enabled : canonical.enabled,
        apiConnected:
          typeof saved.apiConnected === 'boolean'
            ? saved.apiConnected
            : canonical.apiConnected,
      };
    });

    if (!isMigratedToV8Api) {
      window.localStorage.setItem(PLATFORM_SCHEMA_KEY, '1');
    }

    const cleanArticles = parsed.articles.map((article) => {
      const nextAdaptations: typeof article.adaptations = {};
      for (const [pid, item] of Object.entries(article.adaptations || {})) {
        if (validIds.has(pid)) {
          nextAdaptations[pid] = item;
        }
      }
      const hydratedArticle: ArticleItem = {
        ...article,
        adaptations: nextAdaptations,
      };
      if (!isMigratedToV8Api) {
        hydratedArticle.adaptations = buildAdaptationsForArticle(
          hydratedArticle,
          cleanPlatforms,
          true
        );
      }
      return hydratedArticle;
    });

    const isMigratedToSplitContrast =
      window.localStorage.getItem(PROMPT_STYLE_SCHEMA_KEY) === '1';
    if (!isMigratedToSplitContrast) {
      window.localStorage.setItem(PROMPT_STYLE_SCHEMA_KEY, '1');
    }

    const migratedArticles = cleanArticles.map((article) => {
      if (isMigratedToSplitContrast) return article;
      const oldStyle =
        /grunge comic-realism/i.test(article.prompts?.prompt_16_9 || '') ||
        !article.prompts?.prompt_youtube_16_9;
      if (!oldStyle) return article;
      return {
        ...article,
        prompts: buildDeterministicCoverPrompts({
          headline: article.headline,
          coverText: article.coverText,
          shieldText: article.shieldText,
          shieldIcon: article.shieldIcon,
          topic: article.topic,
        }),
      };
    });

    const isMigratedToHumanPrompts =
      window.localStorage.getItem(HUMAN_PROMPTS_SCHEMA_KEY) === '1';
    if (!isMigratedToHumanPrompts) {
      window.localStorage.setItem(HUMAN_PROMPTS_SCHEMA_KEY, '1');
    }

    const basePrompts = parsed.agentPrompts || fallback.agentPrompts;
    const nextAgentPrompts: AgentPrompts = {
      ...basePrompts,
      author: !isMigratedToHumanPrompts ? fallback.agentPrompts.author : basePrompts.author,
      adapterRuEn: !isMigratedToHumanPrompts
        ? fallback.agentPrompts.adapterRuEn
        : basePrompts.adapterRuEn,
      editorArtDirector:
        !isMigratedToSplitContrast ||
        /grunge comic-realism/i.test(basePrompts.editorArtDirector || '')
          ? fallback.agentPrompts.editorArtDirector
          : basePrompts.editorArtDirector,
    };

    return {
      articles: migratedArticles,
      platforms: cleanPlatforms,
      agentPrompts: nextAgentPrompts,
      dailyHistory:
        Array.isArray(parsed.dailyHistory) && parsed.dailyHistory.length > 0
          ? parsed.dailyHistory
          : fallback.dailyHistory,
      selectedArticleId:
        parsed.selectedArticleId ?? parsed.articles[0]?.id ?? '',
      monthlyBaselineArticles:
        typeof parsed.monthlyBaselineArticles === 'number'
          ? parsed.monthlyBaselineArticles
          : fallback.monthlyBaselineArticles,
    };
  } catch {
    return fallback;
  }
}

function getNextArticleId(articles: ArticleItem[]): string {
  let maxNum = 15;
  for (const a of articles) {
    const match = a.id.match(/^A-(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `A-${String(maxNum + 1).padStart(3, '0')}`;
}

export default function App() {
  const [state, setState] = useState<PipelineState>(() => loadSavedState());
  const [fontStep, setFontStep] = useState<number>(() => loadFontStep());
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [globalLangFilter, setGlobalLangFilter] = useState<'Все' | PlatformLang>('Все');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isGeneratingIssue, setIsGeneratingIssue] = useState(false);
  const [isGeneratingNext, setIsGeneratingNext] = useState(false);
  const [isAdaptingWithAi, setIsAdaptingWithAi] = useState(false);
  const [webAppUrl, setWebAppUrl] = useState<string>(() => loadWebAppUrl());
  const [connectionStatus, setConnectionStatus] = useState<SheetConnectionStatus>('disconnected');
  const [connectionError, setConnectionError] = useState<string>('');
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);
  const [uploadingImageIds, setUploadingImageIds] = useState<Record<string, boolean>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [isPublishingApi, setIsPublishingApi] = useState(false);
  const [distributionRecords, setDistributionRecords] = useState<DistributionRecord[]>([]);
  const [lastPublishReport, setLastPublishReport] = useState<{ ok: boolean; text: string } | null>(null);

  const fontScale = FONT_SCALES[fontStep] ?? 1;

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(fontScale));
    try {
      window.localStorage.setItem(FONT_STEP_STORAGE_KEY, String(fontStep));
    } catch {
      // Ignore storage errors
    }
  }, [fontScale, fontStep]);

  const notify = useCallback(
    (
      type: ToastItem['type'],
      message: string,
      options?: { actionLabel?: string; onAction?: () => void }
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id,
          type,
          message,
          actionLabel: options?.actionLabel,
          onAction: options?.onAction,
        },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const syncWithSheet = useCallback(
    async (overrideUrl?: string, options?: { silentSuccess?: boolean }) => {
      const targetUrl = (overrideUrl ?? webAppUrl).trim();
      if (!targetUrl) {
        setConnectionStatus('disconnected');
        setConnectionError('');
        notify('warning', 'Укажите URL веб-приложения Apps Script (.../exec).');
        return;
      }
      if (!isValidWebAppUrl(targetUrl)) {
        const msg = 'Некорректный URL. Ожидается ссылка вида https://script.google.com/.../exec';
        setConnectionStatus('error');
        setConnectionError(msg);
        notify('error', msg);
        return;
      }

      setIsSyncingSheet(true);
      setConnectionError('');
      try {
        const data = await fetchSheetArticles(targetUrl);
        if (!data || !data.ok || !Array.isArray(data.articles)) {
          throw new Error(
            (data && typeof data.error === 'string' && data.error) ||
              'Ответ Apps Script не содержит { ok: true, articles: [...] }'
          );
        }

        const parsedDistribution = Array.isArray(data.distribution)
          ? normalizeDistributionRecords(data.distribution)
          : null;

        if (parsedDistribution) {
          setDistributionRecords(parsedDistribution);
        }

        setState((prev) => {
          let normalized = normalizeSheetArticles(
            data.articles as unknown[],
            prev.platforms,
            prev.articles
          );

          if (parsedDistribution !== null) {
            const distMap = new Map<string, DistributionRecord>();
            for (const rec of parsedDistribution) {
              distMap.set(`${rec.articleId.trim().toLowerCase()}::${rec.platformId}`, rec);
            }
            normalized = normalized.map((article) => {
              const artKey = article.id.trim().toLowerCase();
              const nextAdaptations = { ...article.adaptations };
              for (const platform of prev.platforms) {
                const rec = distMap.get(`${artKey}::${platform.id}`);
                const existing = nextAdaptations[platform.id] || {
                  platformId: platform.id,
                  text: '',
                  deliveryStatus: 'Ожидает' as const,
                };
                if (!rec) {
                  nextAdaptations[platform.id] = {
                    ...existing,
                    deliveryStatus: 'Ожидает',
                    postUrl: undefined,
                    error: undefined,
                    publishedAt: undefined,
                  };
                  continue;
                }
                nextAdaptations[platform.id] = {
                  ...existing,
                  deliveryStatus: rec.status,
                  postUrl: rec.postUrl,
                  error: rec.error,
                  publishedAt: rec.publishedAt,
                };
              }
              return { ...article, adaptations: nextAdaptations };
            });
          }

          const nextSelectedId = normalized.some((a) => a.id === prev.selectedArticleId)
            ? prev.selectedArticleId
            : normalized[0]?.id || '';
          return {
            ...prev,
            articles: normalized,
            selectedArticleId: nextSelectedId,
          };
        });

        setConnectionStatus('connected');
        setConnectionError('');
        if (!options?.silentSuccess) {
          notify('success', `Синхронизировано с Google Таблицей: ${data.articles.length} статей`);
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить очередь из Google Таблицы';
        setConnectionStatus('error');
        setConnectionError(msg);
        notify('error', `Ошибка синхронизации с таблицей: ${msg}`);
      } finally {
        setIsSyncingSheet(false);
      }
    },
    [webAppUrl, notify]
  );

  const handleSaveWebAppUrl = useCallback(
    (nextUrl: string) => {
      const clean = nextUrl.trim();
      saveWebAppUrl(clean);
      setWebAppUrl(clean);
      if (!clean) {
        setConnectionStatus('disconnected');
        setConnectionError('');
        notify('info', 'URL Apps Script удалён. Включён локальный демо-режим.');
        return;
      }
      if (!isValidWebAppUrl(clean)) {
        const msg = 'Некорректный формат ссылки. Нужен URL вида https://script.google.com/.../exec';
        setConnectionStatus('error');
        setConnectionError(msg);
        notify('warning', 'Ссылка сохранена, но проверьте формат (нужен https://.../exec).');
        return;
      }
      setConnectionError('');
      notify('success', 'URL веб-приложения Apps Script сохранён в браузере');
    },
    [notify]
  );

  const handleSaveAndCheckWebAppUrl = useCallback(
    async (nextUrl: string) => {
      const clean = nextUrl.trim();
      saveWebAppUrl(clean);
      setWebAppUrl(clean);
      if (!clean) {
        setConnectionStatus('disconnected');
        setConnectionError('');
        notify('info', 'URL Apps Script очищен. Включён локальный режим.');
        return;
      }
      await syncWithSheet(clean);
    },
    [notify, syncWithSheet]
  );

  useEffect(() => {
    const initialUrl = loadWebAppUrl();
    if (initialUrl && isValidWebAppUrl(initialUrl)) {
      void syncWithSheet(initialUrl, { silentSuccess: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota may be reached if large files are uploaded
    }
  }, [state]);

  const reactiveDailyHistory = useMemo(() => {
    const enabledMap = new Map(state.platforms.filter((p) => p.enabled).map((p) => [p.id, p]));
    let todayApi = 0;
    let todayManual = 0;

    for (const article of state.articles) {
      if (article.id === 'A-013') continue;
      for (const [pid, adaptation] of Object.entries(article.adaptations)) {
        if (adaptation.deliveryStatus !== 'Опубликовано') continue;
        const p = enabledMap.get(pid);
        if (!p) continue;
        if (p.mode === 'API') todayApi += 1;
        else todayManual += 1;
      }
    }

    return state.dailyHistory.map((item, idx) =>
      idx === state.dailyHistory.length - 1
        ? { ...item, apiCount: todayApi, manualCount: 0 }
        : { ...item, manualCount: 0 }
    );
  }, [state.articles, state.platforms, state.dailyHistory]);

  const currentArticle = useMemo(() => {
    return (
      state.articles.find((a) => a.id === state.selectedArticleId) ||
      state.articles[0]
    );
  }, [state.articles, state.selectedArticleId]);

  const issueOfDay = useMemo(() => {
    return pickMostRelevantRelease(state.articles, state.platforms, distributionRecords);
  }, [state.articles, state.platforms, distributionRecords]);

  const openArticleCard = (articleId: string) => {
    setState((prev) => ({ ...prev, selectedArticleId: articleId }));
    setActiveNav('article');
    setMobileMenuOpen(false);
  };

  const updateArticle = useCallback(
    (articleId: string, updater: (prev: ArticleItem) => ArticleItem) => {
      setState((prev) => ({
        ...prev,
        articles: prev.articles.map((a) => (a.id === articleId ? updater(a) : a)),
      }));
    },
    []
  );

  const uploadSingleCoverToDrive = useCallback(
    async (articleId: string, image: UploadedCoverImage, isPrimary: boolean) => {
      const targetUrl = webAppUrl.trim();
      if (!targetUrl || !isValidWebAppUrl(targetUrl)) return;
      if (!image.dataUrl.startsWith('data:')) return;

      setUploadingImageIds((prev) => ({ ...prev, [image.id]: true }));
      setUploadErrors((prev) => {
        if (!(image.id in prev)) return prev;
        const next = { ...prev };
        delete next[image.id];
        return next;
      });
      try {
        const { mimeType, base64Data } = stripDataUrlPrefix(image.dataUrl);
        const aspectRatio = getCoverAspectRatio(image);
        const hasText = getCoverHasText(image);
        const targetChannel = getCoverTargetChannel(image);
        const res = await uploadCoverToDrive(targetUrl, {
          articleId,
          fileName: image.name,
          mimeType,
          base64Data,
          isPrimary,
          aspectRatio,
          hasText,
          targetChannel,
        });
        if (!res.ok || !res.url) {
          throw new Error(res.error || 'Apps Script не вернул ссылку url на загруженный файл');
        }
        const driveUrl = res.url;
        updateArticle(articleId, (prev) => ({
          ...prev,
          images: prev.images.map((img) => {
            if (img.id === image.id) {
              return { ...img, driveUrl, isPrimary: isPrimary ? true : img.isPrimary };
            }
            return isPrimary ? { ...img, isPrimary: false } : img;
          }),
        }));
        setConnectionStatus('connected');
        setConnectionError('');
        notify(
          'success',
          isPrimary
            ? 'Обложка сохранена на Google Диск и привязана как главная'
            : `«${image.name}» сохранена на Google Диск`
        );
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : 'Не удалось загрузить файл на Google Диск';
        setUploadErrors((prev) => ({ ...prev, [image.id]: errMsg }));
        notify('error', `Ошибка загрузки «${image.name}» на Google Диск: ${errMsg}`);
      } finally {
        setUploadingImageIds((prev) => {
          const next = { ...prev };
          delete next[image.id];
          return next;
        });
      }
    },
    [webAppUrl, updateArticle, notify]
  );

  const handleSetPrimaryImage = async (articleId: string, imageId: string) => {
    const article = state.articles.find((a) => a.id === articleId);
    const chosen = article?.images.find((img) => img.id === imageId);

    updateArticle(articleId, (prev) => ({
      ...prev,
      images: prev.images.map((img) => ({ ...img, isPrimary: img.id === imageId })),
    }));

    if (chosen && webAppUrl.trim() && isValidWebAppUrl(webAppUrl) && chosen.dataUrl.startsWith('data:')) {
      await uploadSingleCoverToDrive(articleId, chosen, true);
    } else {
      notify('info', 'Главная обложка обновлена');
    }
  };

  const handleRemoveImage = (articleId: string, imageId: string) => {
    updateArticle(articleId, (prev) => {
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
    setUploadErrors((prev) => {
      if (!(imageId in prev)) return prev;
      const next = { ...prev };
      delete next[imageId];
      return next;
    });
    notify('info', 'Изображение удалено');
  };

  const handleUpdateImageMeta = useCallback(
    (
      articleId: string,
      imageId: string,
      patch: {
        aspectRatio?: CoverAspectRatio;
        hasText?: boolean;
        targetChannel?: CoverTargetChannel;
      }
    ) => {
      updateArticle(articleId, (prev) => ({
        ...prev,
        images: prev.images.map((img) => {
          if (img.id === imageId) {
            return { ...img, ...patch };
          }
          if (
            patch.targetChannel &&
            patch.targetChannel !== 'auto' &&
            img.targetChannel === patch.targetChannel
          ) {
            return { ...img, targetChannel: 'auto' };
          }
          return img;
        }),
      }));
    },
    [updateArticle]
  );

  const handleAutoDistributeCovers = useCallback(
    (articleId: string) => {
      const target = state.articles.find((a) => a.id === articleId);
      if (!target || target.images.length === 0) return;
      const distributed = autoDistributeCoversToChannels(target.images);
      const assignedCount = distributed.filter(
        (img) => getCoverTargetChannel(img) !== 'auto'
      ).length;
      updateArticle(articleId, (prev) => ({
        ...prev,
        images: autoDistributeCoversToChannels(prev.images),
      }));
      notify(
        'success',
        `Обложки распределены по площадкам без повторов: ${assignedCount} из ${target.images.length}`
      );
    },
    [state.articles, updateArticle, notify]
  );

  const handleUploadImages = (articleId: string, files: File[]) => {
    const target = state.articles.find((a) => a.id === articleId);
    if (!target) return;

    const accepted = files.filter((f) => f.type.startsWith('image/'));
    if (accepted.length === 0) {
      notify('warning', 'Поддерживаются только изображения PNG, JPG или WebP.');
      return;
    }

    const availableSlots = 8 - target.images.length;
    if (availableSlots <= 0) {
      notify('warning', 'Достигнут лимит: максимум 8 изображений на статью.');
      return;
    }

    const batch = accepted.slice(0, availableSlots);
    if (accepted.length > availableSlots) {
      notify(
        'info',
        `Загружены первые ${batch.length} файла (лимит 8 изображений на статью).`
      );
    }

    const wasEmpty = target.images.length === 0;
    const usedChannels = new Set<CoverTargetChannel>();
    for (const existing of target.images) {
      const ch = getCoverTargetChannel(existing);
      if (ch !== 'auto') usedChannels.add(ch);
    }

    const detectedChannels: CoverTargetChannel[] = batch.map((file) => {
      const detected = detectTargetChannelFromFileName(file.name);
      if (detected !== 'auto' && !usedChannels.has(detected)) {
        usedChannels.add(detected);
        return detected;
      }
      return 'auto';
    });

    Promise.all(
      batch.map(
        (file, idx) =>
          new Promise<UploadedCoverImage>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = String(reader.result || '');
              const hasText = detectHasTextFromFileName(file.name);
              const targetChannel = detectedChannels[idx];
              void detectAspectRatioFromDataUrl(dataUrl).then((aspectRatio) => {
                resolve({
                  id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
                  name: file.name,
                  dataUrl,
                  isPrimary: wasEmpty && idx === 0,
                  addedAt: new Date().toISOString(),
                  aspectRatio,
                  hasText,
                  targetChannel,
                });
              });
            };
            reader.onerror = () => reject(new Error('Ошибка чтения файла'));
            reader.readAsDataURL(file);
          })
      )
    )
      .then((newImages) => {
        let transitioned = false;
        let distributedForUpload: UploadedCoverImage[] = newImages;
        updateArticle(articleId, (prev) => {
          const combined = autoDistributeCoversToChannels(
            [...prev.images, ...newImages].slice(0, 8)
          );
          if (combined.length > 0 && !combined.some((img) => img.isPrimary)) {
            combined[0] = { ...combined[0], isPrimary: true };
          }
          const newIdSet = new Set(newImages.map((item) => item.id));
          distributedForUpload = combined.filter((item) => newIdSet.has(item.id));
          const shouldPromote =
            prev.images.length === 0 &&
            (prev.status === 'Новая' || prev.status === 'Ждёт обложку');
          if (shouldPromote) transitioned = true;

          return {
            ...prev,
            status: shouldPromote ? 'К публикации' : prev.status,
            images: combined,
          };
        });

        notify(
          'success',
          transitioned
            ? `Загружено и распределено обложек: ${newImages.length}. Статус изменён на «К публикации».`
            : `Добавлено и распределено изображений: ${newImages.length}`
        );

        if (webAppUrl.trim() && isValidWebAppUrl(webAppUrl)) {
          const combinedPreview = autoDistributeCoversToChannels(
            [...target.images, ...newImages].slice(0, 8)
          );
          const channelById = new Map(
            combinedPreview.map((item) => [item.id, item.targetChannel])
          );
          void (async () => {
            for (const img of distributedForUpload) {
              const imgWithChannel: UploadedCoverImage = {
                ...img,
                targetChannel: channelById.get(img.id) || img.targetChannel,
              };
              await uploadSingleCoverToDrive(
                articleId,
                imgWithChannel,
                imgWithChannel.isPrimary
              );
            }
          })();
        }
      })
      .catch(() => {
        notify('error', 'Не удалось прочитать выбранные файлы.');
      });
  };

  const handleAddArticle = async (input: {
    topic: string;
    thesis: string;
    targetUrl: string;
    date: string;
    useAi: boolean;
  }) => {
    const newId = getNextArticleId(state.articles);
    const shortCoverHook =
      input.topic
        .split(/\s+/)
        .slice(0, 3)
        .join(' ')
        .toUpperCase()
        .replace(/[.,:;]+$/, '') + '?!';

    const draftHeadline =
      input.topic.length > 82
        ? `${input.topic.slice(0, 79)}...`
        : `${input.topic} — что скрывают сервисы?!`;

    const draftBody = `${input.topic}\n\n${
      input.thesis ||
      'Привычные платформы собирают данные пользователей и берут скрытую комиссию за доверие.'
    }\n\nВ экосистеме ZION.CITY («Централизованный профиль, контекстные модули») разделены контуры Семья, Журнал, Мессенджер, Почта, Календарь, Новости, Сервисы и ИИ-помощник. Приватность включена по умолчанию, без рекламы и посредников.`;

    let nextArticle: ArticleItem = {
      id: newId,
      date: input.date,
      topic: input.topic,
      thesis: input.thesis || 'Приватность по умолчанию и прямая связь без посредников',
      targetUrl: input.targetUrl,
      status: 'Новая',
      headline: draftHeadline,
      coverText: shortCoverHook,
      shieldText: 'ЗАЩИТА ZION.CITY',
      shieldIcon: 'padlock',
      masterArticleRu: draftBody,
      prompts: buildDeterministicCoverPrompts({
        headline: draftHeadline,
        coverText: shortCoverHook,
        shieldText: 'ЗАЩИТА ZION.CITY',
        shieldIcon: 'padlock',
        topic: input.topic,
      }),
      images: [],
      adaptations: {},
      seoGeo: buildDefaultSeoGeo({
        topic: input.topic,
        thesis: input.thesis || 'Приватность по умолчанию и прямая связь без посредников',
        headline: draftHeadline,
        coverText: shortCoverHook,
        shieldText: 'ЗАЩИТА ZION.CITY',
      }),
      complianceChecks: { ...DEFAULT_COMPLIANCE_CHECKS },
    };

    if (input.useAi) {
      setIsGeneratingIssue(true);
      try {
        const res = await fetch('/api/generate-issue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: input.topic,
            thesis: input.thesis,
            targetUrl: input.targetUrl,
            authorPrompt: state.agentPrompts.author,
            editorPrompt: state.agentPrompts.editorArtDirector,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Ошибка ИИ-генерации');
        }

        const validIcons = new Set<ShieldIconType>([
          'padlock',
          'handshake',
          'family',
          'magnifying glass',
        ]);
        const icon: ShieldIconType = validIcons.has(data.shield_icon)
          ? data.shield_icon
          : 'padlock';

        nextArticle = {
          ...nextArticle,
          status: 'Ждёт обложку',
          headline: data.headline_article || nextArticle.headline,
          coverText: (data.cover_text || nextArticle.coverText).toUpperCase(),
          shieldText: (data.shield_text || nextArticle.shieldText).toUpperCase(),
          shieldIcon: icon,
          masterArticleRu: data.master_article_ru || nextArticle.masterArticleRu,
          prompts: {
            prompt_16_9: data.prompt_16_9 || nextArticle.prompts.prompt_16_9,
            prompt_1_1: data.prompt_1_1 || nextArticle.prompts.prompt_1_1,
            prompt_4_5: data.prompt_4_5 || nextArticle.prompts.prompt_4_5,
            prompt_youtube_16_9:
              data.prompt_youtube_16_9 || nextArticle.prompts.prompt_youtube_16_9,
            prompt_text_free_16_9:
              data.prompt_text_free_16_9 || nextArticle.prompts.prompt_text_free_16_9,
          },
        };
        nextArticle.seoGeo = buildDefaultSeoGeo(nextArticle);
        notify('success', `Выпуск ${newId} сгенерирован через Gemini и добавлен в очередь`);
      } catch (err) {
        notify(
          'error',
          err instanceof Error
            ? err.message
            : 'Не удалось вызвать ИИ-генерацию. Добавлен базовый черновик.'
        );
      } finally {
        setIsGeneratingIssue(false);
      }
    } else {
      notify('success', `Выпуск ${newId} добавлен в очередь`);
    }

    nextArticle.adaptations = buildAdaptationsForArticle(nextArticle, state.platforms, false);

    setState((prev) => ({
      ...prev,
      articles: [nextArticle, ...prev.articles],
      selectedArticleId: nextArticle.id,
    }));
  };

  const handleAiRegenerateIssue = async (articleId: string) => {
    const target = state.articles.find((a) => a.id === articleId);
    if (!target) return;

    setIsGeneratingIssue(true);
    try {
      const res = await fetch('/api/generate-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: target.topic,
          thesis: target.thesis,
          targetUrl: target.targetUrl,
          authorPrompt: state.agentPrompts.author,
          editorPrompt: state.agentPrompts.editorArtDirector,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка ИИ-генерации');
      }

      const validIcons = new Set<ShieldIconType>([
        'padlock',
        'handshake',
        'family',
        'magnifying glass',
      ]);
      const icon: ShieldIconType = validIcons.has(data.shield_icon)
        ? data.shield_icon
        : target.shieldIcon;

      updateArticle(articleId, (prev) => {
        const updated: ArticleItem = {
          ...prev,
          headline: data.headline_article || prev.headline,
          coverText: (data.cover_text || prev.coverText).toUpperCase(),
          shieldText: (data.shield_text || prev.shieldText).toUpperCase(),
          shieldIcon: icon,
          masterArticleRu: data.master_article_ru || prev.masterArticleRu,
          prompts: {
            prompt_16_9: data.prompt_16_9 || prev.prompts.prompt_16_9,
            prompt_1_1: data.prompt_1_1 || prev.prompts.prompt_1_1,
            prompt_4_5: data.prompt_4_5 || prev.prompts.prompt_4_5,
            prompt_youtube_16_9:
              data.prompt_youtube_16_9 || prev.prompts.prompt_youtube_16_9,
            prompt_text_free_16_9:
              data.prompt_text_free_16_9 || prev.prompts.prompt_text_free_16_9,
          },
        };
        updated.adaptations = buildAdaptationsForArticle(updated, state.platforms, true);
        return updated;
      });

      notify('success', `Обвязка и промпты для ${articleId} обновлены через Gemini`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Ошибка вызова Gemini API'
      );
    } finally {
      setIsGeneratingIssue(false);
    }
  };

  const handleResliceAdaptations = (articleId: string) => {
    updateArticle(articleId, (prev) => ({
      ...prev,
      adaptations: buildAdaptationsForArticle(prev, state.platforms, true),
    }));
    notify('success', 'Адаптации под включённые площадки перенарезаны');
  };

  const handleAiAdaptPlatforms = async (articleId: string) => {
    const target = state.articles.find((a) => a.id === articleId);
    if (!target) return;
    const enabled = state.platforms.filter((p) => p.enabled);
    if (enabled.length === 0) {
      notify('warning', 'Нет включённых площадок для адаптации.');
      return;
    }

    setIsAdaptingWithAi(true);
    try {
      const res = await fetch('/api/adapt-platforms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          article: {
            id: target.id,
            headline: target.headline,
            coverText: target.coverText,
            shieldText: target.shieldText,
            masterArticleRu: target.masterArticleRu,
            targetUrl: target.targetUrl,
          },
          platforms: enabled.map((p) => ({
            id: p.id,
            name: p.name,
            lang: p.lang,
            mode: p.mode,
            format: p.format,
          })),
          adapterPrompt: state.agentPrompts.adapterRuEn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка ИИ-адаптации');
      }

      const incoming = new Map<string, string>(
        (data.adaptations || []).map((item: { platformId: string; text: string }) => [
          item.platformId,
          item.text,
        ])
      );

      updateArticle(articleId, (prev) => {
        const nextAdaptations = { ...prev.adaptations };
        for (const p of enabled) {
          const aiText = incoming.get(p.id);
          if (aiText) {
            nextAdaptations[p.id] = {
              platformId: p.id,
              text: aiText,
              deliveryStatus: prev.adaptations[p.id]?.deliveryStatus || 'Ожидает',
              publishedAt: prev.adaptations[p.id]?.publishedAt,
            };
          }
        }
        return { ...prev, adaptations: nextAdaptations };
      });

      notify('success', `ИИ-адаптации для ${incoming.size} площадок (RU/EN) готовы`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Ошибка ИИ-адаптации через Gemini API'
      );
    } finally {
      setIsAdaptingWithAi(false);
    }
  };

  const evaluateArticleCompletion = (
    article: ArticleItem,
    enabledPlatforms: typeof state.platforms
  ): ArticleItem['status'] => {
    if (enabledPlatforms.length === 0) return article.status;
    const allPublished = enabledPlatforms.every(
      (p) => article.adaptations[p.id]?.deliveryStatus === 'Опубликовано'
    );
    if (allPublished) return 'Опубликовано';
    return article.images.length > 0 ? 'К публикации' : article.status;
  };

  const handleGenerateNextIssue = async () => {
    const remoteUrl = webAppUrl.trim();
    if (remoteUrl && isValidWebAppUrl(remoteUrl)) {
      setIsGeneratingNext(true);
      try {
        const res = await triggerScriptGenerate(remoteUrl);
        if (!res.ok) {
          throw new Error(res.error || 'Apps Script вернул ошибку генерации');
        }
        await syncWithSheet(remoteUrl, { silentSuccess: true });
        notify(
          'success',
          res.message || 'Следующая статья сгенерирована в Google Таблице и очередь обновлена'
        );
      } catch (err) {
        notify(
          'error',
          err instanceof Error
            ? `Ошибка генерации через Apps Script: ${err.message}`
            : 'Не удалось сгенерировать следующую статью'
        );
      } finally {
        setIsGeneratingNext(false);
      }
      return;
    }

    // Safe local demo fallback when Web App URL is not set
    const today = new Date().toISOString().slice(0, 10);
    await handleAddArticle({
      topic: 'Как скрытые трекеры в бесплатных сервисах строят профиль вашей семьи',
      thesis:
        'Бесплатные приложения обменивают удобство на поведенческий трекинг. В ZION.CITY приватность включена по умолчанию.',
      targetUrl: 'https://zioncity.app',
      date: today,
      useAi: false,
    });
  };

  const handleRunApiSeeding = (articleId: string) => {
    const target = state.articles.find((a) => a.id === articleId);
    if (target) {
      const compliance = evaluateComplianceRisk(target, getResolvedComplianceChecks(target));
      if (compliance.isBlocked) {
        notify(
          'warning',
          `Автопостинг заблокирован: риск Анти-бан ${compliance.score}/10 (нужно ≤ 3).`
        );
        return;
      }
    }

    const remoteUrl = webAppUrl.trim();
    if (remoteUrl && isValidWebAppUrl(remoteUrl)) {
      const coverMap: PublishCoverMapEntry[] = target
        ? target.images
            .map((img) => ({
              url: img.driveUrl?.trim() || '',
              targetChannel: getCoverTargetChannel(img),
              aspectRatio: getCoverAspectRatio(img),
              hasText: getCoverHasText(img),
              isPrimary: Boolean(img.isPrimary),
            }))
            .filter((entry) => Boolean(entry.url))
        : [];

      setIsPublishingApi(true);
      void (async () => {
        try {
          const res = await triggerScriptPublish(remoteUrl, coverMap);
          if (!res.ok) {
            throw new Error(res.error || 'Ошибка публикации в Apps Script');
          }
          const publishedNum =
            typeof res.published === 'number'
              ? res.published
              : typeof res.publishedCount === 'number'
                ? res.publishedCount
                : 0;
          const errorsNum =
            typeof res.errorCount === 'number'
              ? res.errorCount
              : typeof res.errors === 'number'
                ? res.errors
                : Array.isArray(res.errors)
                  ? res.errors.length
                  : 0;

          await syncWithSheet(remoteUrl, { silentSuccess: true });
          const reportText =
            res.message ||
            `Ответ сервера: опубликовано ${publishedNum}, ошибок ${errorsNum}`;
          setLastPublishReport({
            ok: errorsNum === 0,
            text: reportText,
          });
          notify(errorsNum > 0 ? 'warning' : 'success', reportText);
        } catch (err) {
          const errText =
            err instanceof Error
              ? `Ошибка публикации: ${err.message}`
              : 'Не удалось выполнить автопубликацию';
          setLastPublishReport({
            ok: false,
            text: errText,
          });
          notify('error', errText);
        } finally {
          setIsPublishingApi(false);
        }
      })();
      return;
    }

    const enabled = state.platforms.filter((p) => p.enabled);
    const apiEnabled = enabled.filter((p) => p.mode === 'API');
    if (apiEnabled.length === 0) {
      notify('warning', 'Нет включённых API-площадок.');
      return;
    }

    const now = new Date().toISOString();
    let dispatchedCount = 0;

    updateArticle(articleId, (prev) => {
      const nextAdaptations = { ...prev.adaptations };
      for (const p of apiEnabled) {
        const existing = nextAdaptations[p.id];
        if (!existing || existing.deliveryStatus !== 'Опубликовано') {
          dispatchedCount += 1;
        }
        nextAdaptations[p.id] = {
          platformId: p.id,
          text: existing?.text || '',
          deliveryStatus: 'Опубликовано',
          publishedAt: now,
        };
      }
      const nextArticle: ArticleItem = {
        ...prev,
        adaptations: nextAdaptations,
      };
      nextArticle.status = evaluateArticleCompletion(nextArticle, enabled);
      return nextArticle;
    });

    notify(
      'success',
      dispatchedCount > 0
        ? `Демо-посев по API выполнен: отправлено ${dispatchedCount} постов`
        : 'Все активные API-площадки уже опубликованы — статусы синхронизированы'
    );
  };

  const handlePublishSinglePlatform = (articleId: string, platformId: string) => {
    const platform = state.platforms.find((p) => p.id === platformId);
    const enabled = state.platforms.filter((p) => p.enabled);
    if (!platform) return;

    if (platform.mode === 'API') {
      const target = state.articles.find((a) => a.id === articleId);
      if (target) {
        const compliance = evaluateComplianceRisk(target, getResolvedComplianceChecks(target));
        if (compliance.isBlocked) {
          notify(
            'warning',
            `Публикация в ${platform.name} заблокирована: риск Анти-бан ${compliance.score}/10 (нужно ≤ 3).`
          );
          return;
        }
      }
    }

    const now = new Date().toISOString();
    let nextLabel = '';

    updateArticle(articleId, (prev) => {
      const current = prev.adaptations[platformId] || {
        platformId,
        text: '',
        deliveryStatus: 'Ожидает' as const,
      };

      const nextDeliveryStatus =
        platform.mode === 'Вручную' && current.deliveryStatus === 'Опубликовано'
          ? 'Ожидает'
          : 'Опубликовано';

      nextLabel =
        nextDeliveryStatus === 'Опубликовано'
          ? platform.mode === 'API'
            ? `${platform.name}: отправлено через API`
            : `${platform.name}: отмечено как опубликовано`
          : `${platform.name}: возвращено в ожидание`;

      const nextArticle: ArticleItem = {
        ...prev,
        adaptations: {
          ...prev.adaptations,
          [platformId]: {
            ...current,
            deliveryStatus: nextDeliveryStatus,
            publishedAt: nextDeliveryStatus === 'Опубликовано' ? now : undefined,
          },
        },
      };
      nextArticle.status = evaluateArticleCompletion(nextArticle, enabled);
      return nextArticle;
    });

    if (nextLabel) {
      notify('success', nextLabel);
    }
  };

  const handleTogglePlatform = (platformId: string) => {
    setState((prev) => {
      const nextPlatforms = prev.platforms.map((p) =>
        p.id === platformId ? { ...p, enabled: !p.enabled } : p
      );

      const nextArticles = prev.articles.map((article) => ({
        ...article,
        adaptations: buildAdaptationsForArticle(article, nextPlatforms, true),
      }));

      return {
        ...prev,
        platforms: nextPlatforms,
        articles: nextArticles,
      };
    });
  };

  const handleSaveAgentPrompts = (nextPrompts: AgentPrompts) => {
    setState((prev) => ({ ...prev, agentPrompts: nextPrompts }));
    notify('success', 'Системные промпты агентов сохранены');
  };

  const handleClearData = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setDistributionRecords([]);
    setLastPublishReport(null);
    setState((prev) => ({
      ...prev,
      articles: [],
      selectedArticleId: '',
      monthlyBaselineArticles: 0,
      dailyHistory: createZeroDailyHistory(),
    }));
    notify('info', 'Данные очищены. Можно добавлять первую реальную тему', {
      actionLabel: 'Перейти к созданию темы',
      onAction: () => setActiveNav('queue'),
    });
  };

  const handleRestoreDemoData = () => {
    const fresh = createInitialPipelineState();
    setState((prev) => ({
      ...fresh,
      platforms: prev.platforms,
      agentPrompts: prev.agentPrompts,
      articles: fresh.articles.map((article) => ({
        ...article,
        adaptations: buildAdaptationsForArticle(article, prev.platforms, true),
      })),
    }));
    notify('success', 'Демо-данные восстановлены');
  };

  const currentBreadcrumb =
    NAV_ITEMS.find((item) => item.id === activeNav)?.breadcrumb || 'Обзор конвейера';

  return (
    <div className="min-h-screen flex bg-[#F6F4EF] text-[#16181A]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-[#141619]/50 lg:hidden"
        />
      )}

      {/* Fixed Matte Graphite Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[272px] shrink-0 bg-[#141619] border-r border-[#25282C] flex flex-col justify-between transition-transform duration-150 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Block */}
          <div className="px-5 py-4 border-b border-[#25282C] flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#1E2125] border border-[#3D4248] flex items-center justify-center shrink-0">
                <Terminal className="w-4 h-4 text-[#C89B3C]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-ui-md font-bold tracking-tight text-[#FFFFFF] whitespace-nowrap leading-tight">
                  ZION.CITY
                </div>
                <div className="text-ui-2xs font-medium text-[#C89B3C] whitespace-nowrap leading-tight mt-0.5">
                  Конвейер контента
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Закрыть меню"
              className="lg:hidden p-1 text-[#8B9299] hover:text-[#D1D5DB]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 5 Clean Rectangular Nav Buttons */}
          <nav aria-label="Основная навигация" className="p-3 space-y-1">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeNav === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveNav(id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-ui-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1E2125] border-[#3D4248] text-[#FFFFFF]'
                      : 'border-transparent text-[#8B9299] hover:text-[#D1D5DB] hover:bg-[#1E2125]/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#C89B3C]' : 'text-[#8B9299]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {id === 'queue' && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-[#C89B3C]' : 'text-[#8B9299]'
                      }`}
                    >
                      {state.articles.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Connection Status Badge */}
        <div className="p-3.5 border-t border-[#25282C]">
          <div className="px-3 py-2 rounded-lg bg-[#1E2125] border border-[#3D4248]/70 flex items-center justify-between gap-2">
            {isValidWebAppUrl(webAppUrl) ? (
              <span className="inline-flex items-center gap-1.5 text-ui-2xs font-medium text-[#D1D5DB] whitespace-nowrap">
                <span className="text-[#10B981]" aria-hidden="true">
                  ●
                </span>
                <span>Подключено ·</span>
                <span className="font-mono tabular-nums text-[#C89B3C]">
                  {state.platforms.filter((p) => p.enabled).length} API
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-ui-2xs font-medium text-[#8B9299] whitespace-nowrap">
                <span aria-hidden="true">○</span>
                <span>Не подключено</span>
              </span>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean White Top Header */}
        <header className="sticky top-0 z-20 min-h-14 py-2 bg-[#FFFFFF] border-b border-[#E5E2DC] px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Открыть меню"
              className="lg:hidden p-1.5 text-[#52575C] hover:text-[#16181A] border border-[#D5CFC5] rounded-md"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => setActiveNav('overview')}
                className="text-[#52575C] hover:text-[#16181A] hidden sm:inline whitespace-nowrap transition-colors"
              >
                Главная
              </button>
              <span className="text-[#D5CFC5] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-[#16181A] truncate">{currentBreadcrumb}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Font Size +/- Adjuster (3 clicks each direction) */}
            <div
              role="group"
              aria-label="Размер шрифта"
              className="inline-flex items-center gap-0.5 p-0.5 bg-[#E5E2DC] rounded-full"
            >
              <button
                type="button"
                disabled={fontStep <= -3}
                onClick={() => setFontStep((prev) => Math.max(-3, prev - 1))}
                aria-label="Уменьшить шрифт"
                title="Уменьшить шрифт (до 3 шагов)"
                className="w-7 h-7 inline-flex items-center justify-center text-xs font-semibold rounded-full bg-[#FFFFFF] text-[#16181A] hover:bg-[#181A1D] hover:text-[#FFFFFF] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setFontStep(0)}
                title="Сбросить размер шрифта к базовому (100%)"
                className="px-2 h-7 inline-flex items-center justify-center font-mono tabular-nums text-[11px] font-medium text-[#16181A] hover:text-[#9A6F1D] transition-colors whitespace-nowrap"
              >
                {Math.round(fontScale * 100)}%
              </button>
              <button
                type="button"
                disabled={fontStep >= 3}
                onClick={() => setFontStep((prev) => Math.min(3, prev + 1))}
                aria-label="Увеличить шрифт"
                title="Увеличить шрифт (до 3 шагов)"
                className="w-7 h-7 inline-flex items-center justify-center text-xs font-semibold rounded-full bg-[#FFFFFF] text-[#16181A] hover:bg-[#181A1D] hover:text-[#FFFFFF] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                +
              </button>
            </div>

            {/* Segmented Language Capsule RU | EN | Все */}
            <div
              role="group"
              aria-label="Фильтр языка площадок"
              className="hidden sm:inline-flex items-center gap-0.5 p-0.5 bg-[#E5E2DC] rounded-full"
            >
              {LANG_OPTIONS.map((lang) => {
                const active = globalLangFilter === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setGlobalLangFilter(lang)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#181A1D] text-[#FFFFFF]'
                        : 'text-[#52575C] hover:text-[#16181A]'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveNav('queue');
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
              <span>Новая тема</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeNav === 'overview' && (
            <OverviewDashboard
              articles={state.articles}
              platforms={state.platforms}
              dailyHistory={reactiveDailyHistory}
              monthlyBaselineArticles={state.monthlyBaselineArticles}
              issueOfDay={issueOfDay}
              globalLangFilter={globalLangFilter}
              fontScale={fontScale}
              uploadingImageIds={uploadingImageIds}
              uploadErrors={uploadErrors}
              hasWebAppUrl={isValidWebAppUrl(webAppUrl)}
              isPublishingApi={isPublishingApi}
              isSyncingSheet={isSyncingSheet}
              distributionRecords={distributionRecords}
              lastPublishReport={lastPublishReport}
              onUploadImages={handleUploadImages}
              onSetPrimaryImage={handleSetPrimaryImage}
              onRemoveImage={handleRemoveImage}
              onUpdateImageMeta={handleUpdateImageMeta}
              onAutoDistributeCovers={handleAutoDistributeCovers}
              onPublishApi={handleRunApiSeeding}
              onRefreshStatuses={(options) => {
                void syncWithSheet(undefined, options);
              }}
              onUpdateArticle={updateArticle}
              onNotify={notify}
              onOpenArticle={openArticleCard}
              onOpenQueue={() => setActiveNav('queue')}
              onOpenPlatforms={() => setActiveNav('platforms')}
              onOpenConnection={() => setActiveNav('connection')}
              onClearData={handleClearData}
              onRestoreDemoData={handleRestoreDemoData}
            />
          )}

          {activeNav === 'queue' && (
            <QueueView
              articles={state.articles}
              isGeneratingIssue={isGeneratingIssue}
              isGeneratingNext={isGeneratingNext}
              isSyncingSheet={isSyncingSheet}
              isSheetConnected={connectionStatus === 'connected' && Boolean(webAppUrl.trim())}
              onAddArticle={handleAddArticle}
              onGenerateNext={handleGenerateNextIssue}
              onOpenArticle={openArticleCard}
            />
          )}

          {activeNav === 'article' &&
            (currentArticle ? (
              <ArticleEditorView
                article={currentArticle}
                articles={state.articles}
                platforms={state.platforms}
                globalLangFilter={globalLangFilter}
                isGeneratingIssue={isGeneratingIssue}
                isGeneratingNext={isGeneratingNext}
                isAdaptingWithAi={isAdaptingWithAi}
                isPublishingApi={isPublishingApi}
                uploadingImageIds={uploadingImageIds}
                uploadErrors={uploadErrors}
                hasWebAppUrl={isValidWebAppUrl(webAppUrl)}
                isSheetConnected={connectionStatus === 'connected' && Boolean(webAppUrl.trim())}
                lastPublishReport={lastPublishReport}
                onSelectArticle={(id) =>
                  setState((prev) => ({ ...prev, selectedArticleId: id }))
                }
                onUpdateArticle={updateArticle}
                onUploadImages={handleUploadImages}
                onSetPrimaryImage={handleSetPrimaryImage}
                onRemoveImage={handleRemoveImage}
                onUpdateImageMeta={handleUpdateImageMeta}
                onAutoDistributeCovers={handleAutoDistributeCovers}
                onResliceAdaptations={handleResliceAdaptations}
                onAiAdaptPlatforms={handleAiAdaptPlatforms}
                onAiRegenerateIssue={handleAiRegenerateIssue}
                onGenerateNext={handleGenerateNextIssue}
                onRunApiSeeding={handleRunApiSeeding}
                onPublishSinglePlatform={handlePublishSinglePlatform}
                onOpenConnection={() => setActiveNav('connection')}
                onNotify={notify}
              />
            ) : (
              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-10 text-center max-w-xl mx-auto">
                <h2 className="text-base font-semibold text-[#16181A]">
                  Нет активных выпусков
                </h2>
                <p className="mt-1.5 text-sm text-[#52575C]">
                  Добавьте первую тему в очереди, чтобы открыть карточку статьи, промпты и
                  адаптации.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveNav('queue')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
                    <span>Перейти к созданию темы</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreDemoData}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
                    <span>Вернуть демо-данные</span>
                  </button>
                </div>
              </div>
            ))}

          {activeNav === 'platforms' && (
            <PlatformsAgentsView
              platforms={state.platforms}
              agentPrompts={state.agentPrompts}
              globalLangFilter={globalLangFilter}
              webAppUrl={webAppUrl}
              connectionStatus={connectionStatus}
              isSyncingSheet={isSyncingSheet}
              onSaveWebAppUrl={handleSaveWebAppUrl}
              onSyncWithSheet={(overrideUrl) => syncWithSheet(overrideUrl)}
              onTogglePlatform={handleTogglePlatform}
              onSaveAgentPrompts={handleSaveAgentPrompts}
            />
          )}

          {activeNav === 'guide' && (
            <GuideView
              hasArticles={state.articles.length > 0}
              onNavigate={(section) => setActiveNav(section)}
            />
          )}

          {activeNav === 'connection' && (
            <ConnectionView
              webAppUrl={webAppUrl}
              connectionStatus={connectionStatus}
              connectionError={connectionError}
              isSyncingSheet={isSyncingSheet}
              onSaveAndCheck={handleSaveAndCheckWebAppUrl}
              onSyncWithSheet={(overrideUrl) => syncWithSheet(overrideUrl)}
              onClearWebAppUrl={() => handleSaveWebAppUrl('')}
            />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
