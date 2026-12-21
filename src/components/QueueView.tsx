import { useState, type FormEvent } from 'react';
import { ArrowUpRight, ListChecks, Loader2, PenLine, Plus, Sparkles } from 'lucide-react';
import type { ArticleItem, ArticleStatus } from '../types/pipeline';
import { StatusLabel } from './StatusLabel';

interface QueueViewProps {
  articles: ArticleItem[];
  isGeneratingIssue: boolean;
  isGeneratingNext: boolean;
  isSyncingSheet: boolean;
  isSheetConnected: boolean;
  onAddArticle: (input: {
    topic: string;
    thesis: string;
    targetUrl: string;
    date: string;
    useAi: boolean;
  }) => Promise<void>;
  onGenerateNext: () => Promise<void>;
  onOpenArticle: (articleId: string) => void;
}

type StatusFilter = 'Все' | ArticleStatus;

const FILTERS: StatusFilter[] = [
  'Все',
  'Новая',
  'Ждёт обложку',
  'Нужна проверка',
  'К публикации',
  'Опубликовано',
];

export function QueueView({
  articles,
  isGeneratingIssue,
  isGeneratingNext,
  isSyncingSheet,
  isSheetConnected,
  onAddArticle,
  onGenerateNext,
  onOpenArticle,
}: QueueViewProps) {
  const [topic, setTopic] = useState('');
  const [thesis, setThesis] = useState('');
  const [targetUrl, setTargetUrl] = useState('https://zioncity.app');
  const [date, setDate] = useState('2026-12-20');
  const [filter, setFilter] = useState<StatusFilter>('Все');

  const handleSubmit = async (e: FormEvent, useAi: boolean) => {
    e.preventDefault();
    if (!topic.trim()) return;
    await onAddArticle({
      topic: topic.trim(),
      thesis: thesis.trim(),
      targetUrl: targetUrl.trim() || 'https://zioncity.app',
      date,
      useAi,
    });
    setTopic('');
    setThesis('');
  };

  const filteredArticles =
    filter === 'Все' ? articles : articles.filter((a) => a.status === filter);

  return (
    <div className="space-y-6">
      {/* 01. Add Task Form */}
      <form
        onSubmit={(e) => handleSubmit(e, false)}
        className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5"
      >
        <div className="flex items-start gap-2.5 mb-4">
          <PenLine className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-ui-lg font-semibold text-[#16181A]">
              <span className="font-mono text-[#9A6F1D] mr-1.5">01.</span>
              Новое задание в конвейер
            </h2>
            <p className="text-xs text-[#52575C] mt-0.5">
              Задайте тему и тезис — пульт подготовит заголовки, промпты обложек и адаптации
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label htmlFor="queue-topic" className="block text-xs font-medium text-[#52575C] mb-1.5">
              Тема статьи *
            </label>
            <input
              id="queue-topic"
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Например: Комиссии агрегаторов съедают прибыль частных мастеров"
              className="w-full px-3 py-2 text-sm bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] placeholder:text-[#8B9299] focus:outline-none focus:border-[#181A1D]"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="queue-url" className="block text-xs font-medium text-[#52575C] mb-1.5">
              Целевая ссылка
            </label>
            <input
              id="queue-url"
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://zioncity.app"
              className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="queue-date" className="block text-xs font-medium text-[#52575C] mb-1.5">
              Дата выпуска
            </label>
            <input
              id="queue-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
            />
          </div>

          <div className="md:col-span-12">
            <label htmlFor="queue-thesis" className="block text-xs font-medium text-[#52575C] mb-1.5">
              Ключевая боль / тезис
            </label>
            <textarea
              id="queue-thesis"
              rows={2}
              value={thesis}
              onChange={(e) => setThesis(e.target.value)}
              placeholder="Почему посредники и рекламные аукционы забирают доход, и как в ZION.CITY работает прямая репутация..."
              className="w-full px-3 py-2 text-sm bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] placeholder:text-[#8B9299] focus:outline-none focus:border-[#181A1D]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={isGeneratingIssue || !topic.trim()}
            onClick={(e) => handleSubmit(e, true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {isGeneratingIssue ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#9A6F1D]" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
            )}
            <span>Добавить + ИИ-генерация (Gemini)</span>
          </button>

          <button
            type="submit"
            disabled={isGeneratingIssue || !topic.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Добавить</span>
          </button>
        </div>
      </form>

      {/* 02. Queue List & Filters */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E5E2DC]">
          <div className="flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
            <h2 className="text-ui-lg font-semibold text-[#16181A]">
              <span className="font-mono text-[#9A6F1D] mr-1.5">02.</span>
              Очередь выпусков{' '}
              <span className="text-xs font-mono tabular-nums text-[#52575C] ml-1">
                ({filteredArticles.length})
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isGeneratingNext || isSyncingSheet}
              onClick={() => void onGenerateNext()}
              title={
                isSheetConnected
                  ? 'Отправить action: generate в Google Apps Script и обновить очередь'
                  : 'Сгенерировать следующую статью локально (демо-режим)'
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {isGeneratingNext ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C89B3C]" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
              )}
              <span>Сгенерировать следующую (ИИ)</span>
            </button>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E5E2DC] rounded-full">
              {FILTERS.map((item) => {
                const active = filter === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilter(item)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#181A1D] text-[#FFFFFF]'
                        : 'text-[#52575C] hover:text-[#16181A]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-[#52575C]">Нет статей со статусом «{filter}».</p>
            <button
              type="button"
              onClick={() => setFilter('Все')}
              className="mt-3 px-3.5 py-1.5 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] rounded-lg hover:bg-[#F6F4EF]"
            >
              Показать все статьи
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#FCFBFA] text-xs font-medium text-[#52575C]">
                  <th className="py-2.5 px-5">ID</th>
                  <th className="py-2.5 px-4">Дата</th>
                  <th className="py-2.5 px-4">Тема и заголовок</th>
                  <th className="py-2.5 px-4">Статус</th>
                  <th className="py-2.5 px-4">Картинки</th>
                  <th className="py-2.5 px-5 text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC] text-ui-sm">
                {filteredArticles.map((article) => (
                  <tr key={article.id} className="hover:bg-[#F6F4EF]/70 transition-colors">
                    <td className="py-3 px-5 font-mono tabular-nums text-xs font-semibold text-[#9A6F1D] whitespace-nowrap">
                      {article.id}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#52575C] whitespace-nowrap">
                      {article.date}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <p className="font-medium text-[#16181A] truncate">{article.headline}</p>
                      <p className="text-xs text-[#52575C] truncate mt-0.5">{article.topic}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusLabel status={article.status} />
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#16181A] whitespace-nowrap">
                      {article.images.length}/6
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(article.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>Открыть</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
