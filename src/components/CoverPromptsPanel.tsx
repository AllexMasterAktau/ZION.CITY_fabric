import { useState } from 'react';
import { Check, Copy, Palette, RefreshCw } from 'lucide-react';
import type { ArticleItem } from '../types/pipeline';
import { copyToClipboard } from '../utils/clipboard';
import { buildAllPlatformCoverPrompts } from '../utils/platformCoverPrompts';

interface CoverPromptsPanelProps {
  article: ArticleItem;
  onUpdateArticle: (articleId: string, updater: (prev: ArticleItem) => ArticleItem) => void;
  onNotify: (type: 'success' | 'warning' | 'error' | 'info', message: string) => void;
}

export function CoverPromptsPanel({
  article,
  onUpdateArticle,
  onNotify,
}: CoverPromptsPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cards = buildAllPlatformCoverPrompts(article, 'with_text');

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

  const handleUpdatePrompt = (overrideKey: string, nextValue: string) => {
    onUpdateArticle(article.id, (prev) => ({
      ...prev,
      platformCoverPrompts: {
        ...(prev.platformCoverPrompts || {}),
        [overrideKey]: nextValue,
      },
    }));
  };

  const handleResetPrompt = (overrideKey: string) => {
    onUpdateArticle(article.id, (prev) => {
      if (!prev.platformCoverPrompts || !(overrideKey in prev.platformCoverPrompts)) {
        return prev;
      }
      const next = { ...prev.platformCoverPrompts };
      delete next[overrideKey];
      return {
        ...prev,
        platformCoverPrompts: next,
      };
    });
  };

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
            <p className="text-xs text-[#52575C] mt-0.5">
              Кликбейтные сюжеты и триггерные заголовки по смыслу выпуска «{article.id}»
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {cards.map((card) => {
          const overrideKey = `${card.id}::with_text`;
          const isCopied = copiedKey === card.id;

          return (
            <article
              key={card.id}
              className="rounded-[10px] border border-[#E2DDD4] bg-[#FCFBFA] p-3 space-y-2 flex flex-col"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="text-sm font-semibold text-[#16181A] whitespace-nowrap">
                    {card.name}
                  </span>
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border whitespace-nowrap ${
                      card.lang === 'RU'
                        ? 'bg-[#C89B3C]/15 text-[#9A6F1D] border-[#C89B3C]/45'
                        : 'bg-[#181A1D]/6 text-[#16181A] border-[#D5CFC5]'
                    }`}
                  >
                    {card.lang}
                  </span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#F6F4EF] border border-[#E2DDD4] text-[11px] font-mono tabular-nums text-[#52575C] whitespace-nowrap">
                    {card.sizeLabel}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {card.isOverridden && (
                    <button
                      type="button"
                      onClick={() => handleResetPrompt(overrideKey)}
                      title="Вернуть автоматически собранный промпт"
                      className="inline-flex items-center justify-center p-1 text-[#52575C] hover:text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-md transition-colors"
                      aria-label={`Сбросить промпт ${card.name}`}
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(card.id, card.prompt, `Промпт ${card.name} (${card.lang})`)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-md transition-colors whitespace-nowrap"
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#9A6F1D]" aria-hidden="true" />
                    )}
                    <span>{isCopied ? 'Скопировано' : 'Копировать'}</span>
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#52575C] leading-snug" title={card.compositionNote}>
                {card.compositionNote}
              </p>

              <textarea
                rows={4}
                value={card.prompt}
                onChange={(e) => handleUpdatePrompt(overrideKey, e.target.value)}
                aria-label={`Промпт обложки для ${card.name}`}
                className="w-full px-2.5 py-2 text-[11px] font-mono leading-relaxed bg-[#FFFFFF] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D] resize-y"
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}
