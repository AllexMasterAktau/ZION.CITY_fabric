import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Loader2, Palette, Sparkles } from 'lucide-react';
import type { ArticleItem } from '../types/pipeline';
import { copyToClipboard } from '../utils/clipboard';
import {
  PLATFORM_COVER_SPECS,
  buildPromptsFromArticleAndSheet,
  loadStoredArticlePrompts,
  requestGeminiCoverPrompts,
  saveStoredArticlePrompts,
  type PlatformCoverId,
  type StoredArticleCoverPrompts,
} from '../utils/platformCoverPrompts';

interface CoverPromptsPanelProps {
  article: ArticleItem;
  onUpdateArticle?: (articleId: string, updater: (prev: ArticleItem) => ArticleItem) => void;
  onNotify: (type: 'success' | 'warning' | 'error' | 'info', message: string) => void;
}

export function CoverPromptsPanel({ article, onNotify }: CoverPromptsPanelProps) {
  const [stored, setStored] = useState<StoredArticleCoverPrompts | null>(() =>
    loadStoredArticlePrompts(article.id)
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const activeArticleIdRef = useRef<string>(article.id);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    activeArticleIdRef.current = article.id;
    abortRef.current?.abort();
    abortRef.current = null;

    const cached = loadStoredArticlePrompts(article.id);
    if (cached) {
      setStored(cached);
      setIsGenerating(false);
      return;
    }

    const derived = buildPromptsFromArticleAndSheet(article);
    saveStoredArticlePrompts(derived);
    setStored(derived);

    const hasContent =
      (article.headline || article.topic || '').trim().length > 4 ||
      (article.masterArticleRu || '').trim().length > 30;

    if (!hasContent) {
      setIsGenerating(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);

    requestGeminiCoverPrompts(article, controller.signal)
      .then((generated) => {
        if (controller.signal.aborted || activeArticleIdRef.current !== article.id) {
          return;
        }
        saveStoredArticlePrompts(generated);
        setStored(generated);
      })
      .catch(() => {
        // Keep clean Column K / article-derived prompts if silent background Gemini call is unavailable
      })
      .finally(() => {
        if (!controller.signal.aborted && activeArticleIdRef.current === article.id) {
          setIsGenerating(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [article.id]);

  // Strictly isolate displayed prompts to the currently selected article id
  const activePrompts = useMemo<StoredArticleCoverPrompts>(() => {
    if (stored && stored.articleId === article.id) {
      return stored;
    }
    const cached = loadStoredArticlePrompts(article.id);
    if (cached) {
      return cached;
    }
    return buildPromptsFromArticleAndSheet(article);
  }, [stored, article]);

  const handleRegenerate = async () => {
    if (isGenerating) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestedId = article.id;

    setIsGenerating(true);
    try {
      const generated = await requestGeminiCoverPrompts(article, controller.signal);
      if (controller.signal.aborted || activeArticleIdRef.current !== requestedId) {
        return;
      }
      saveStoredArticlePrompts(generated);
      setStored(generated);
      onNotify('success', `Создано 8 уникальных промптов через Gemini для ${requestedId}`);
    } catch (err) {
      if (controller.signal.aborted || activeArticleIdRef.current !== requestedId) {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Не удалось сгенерировать промпты через Gemini.';
      onNotify('error', message);
    } finally {
      if (!controller.signal.aborted && activeArticleIdRef.current === requestedId) {
        setIsGenerating(false);
      }
    }
  };

  const handleCopy = async (cardId: string, text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(cardId);
      setTimeout(() => setCopiedKey((prev) => (prev === cardId ? null : prev)), 1500);
      onNotify('success', `${label} скопирован в буфер обмена`);
    } else {
      onNotify('error', 'Не удалось скопировать текст. Выделите и скопируйте вручную.');
    }
  };

  const handleUpdatePrompt = (specId: PlatformCoverId, nextValue: string) => {
    const existingEntry = activePrompts.items[specId];
    const next: StoredArticleCoverPrompts = {
      ...activePrompts,
      articleId: article.id,
      updatedAt: new Date().toISOString(),
      items: {
        ...activePrompts.items,
        [specId]: {
          prompt: nextValue,
          note: existingEntry?.note,
        },
      },
    };
    saveStoredArticlePrompts(next);
    setStored(next);
  };

  const sourceLabel =
    activePrompts.source === 'gemini'
      ? 'Источник: Gemini (8 уникальных сцен)'
      : 'Источник: текст статьи и колонка K';

  return (
    <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Palette className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-ui-lg font-semibold text-[#16181A]">
              <span className="font-mono text-[#9A6F1D] mr-1.5">ШАГ 2 ·</span>
              Промпты для обложек (8 площадок: 1 RU + 7 EN)
            </h2>
            <p className="text-xs text-[#52575C] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>Живые сюжеты строго под выпуск «{article.id}»</span>
              <span className="text-[#D5CFC5]" aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-[#9A6F1D]">{sourceLabel}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleRegenerate()}
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2A2E33] disabled:opacity-60 disabled:cursor-not-allowed rounded-[8px] transition-colors whitespace-nowrap shrink-0"
        >
          {isGenerating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C89B3C]" aria-hidden="true" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
          )}
          <span>
            {isGenerating
              ? 'Генерирую 8 промптов...'
              : '✨ Сгенерировать 8 новых промптов под эту статью'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {PLATFORM_COVER_SPECS.map((spec) => {
          const entry = activePrompts.items[spec.id];
          const promptText = entry?.prompt || '';
          const noteText = entry?.note || spec.defaultNote;
          const isCopied = copiedKey === spec.id;

          return (
            <article
              key={`${article.id}-${spec.id}`}
              className="rounded-[10px] border border-[#E2DDD4] bg-[#FCFBFA] p-3 space-y-2 flex flex-col"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="text-sm font-semibold text-[#16181A] whitespace-nowrap">
                    {spec.name}
                  </span>
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border whitespace-nowrap ${
                      spec.lang === 'RU'
                        ? 'bg-[#C89B3C]/15 text-[#9A6F1D] border-[#C89B3C]/45'
                        : 'bg-[#181A1D]/6 text-[#16181A] border-[#D5CFC5]'
                    }`}
                  >
                    {spec.lang}
                  </span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#F6F4EF] border border-[#E2DDD4] text-[11px] font-mono tabular-nums text-[#52575C] whitespace-nowrap">
                    {spec.sizeLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(spec.id, promptText, `Промпт ${spec.name} (${spec.lang})`)
                  }
                  disabled={!promptText}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {isCopied ? (
                    <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#9A6F1D]" aria-hidden="true" />
                  )}
                  <span>{isCopied ? 'Скопировано' : 'Копировать'}</span>
                </button>
              </div>

              <p className="text-[11px] text-[#52575C] leading-snug" title={noteText}>
                {noteText}
              </p>

              <textarea
                rows={4}
                value={promptText}
                onChange={(e) => handleUpdatePrompt(spec.id, e.target.value)}
                aria-label={`Промпт обложки для ${spec.name}`}
                className="w-full px-2.5 py-2 text-[11px] font-mono leading-relaxed bg-[#FFFFFF] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D] resize-y"
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}
