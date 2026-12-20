import { useEffect, useState, type FormEvent } from 'react';
import {
  Bot,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  RefreshCw,
  Save,
} from 'lucide-react';
import type { AgentPrompts, PlatformConfig, PlatformLang } from '../types/pipeline';
import { StatusLabel } from './StatusLabel';

export type SheetConnectionStatus = 'disconnected' | 'connected' | 'error';

interface PlatformsAgentsViewProps {
  platforms: PlatformConfig[];
  agentPrompts: AgentPrompts;
  globalLangFilter: 'Все' | PlatformLang;
  webAppUrl: string;
  connectionStatus: SheetConnectionStatus;
  isSyncingSheet: boolean;
  onSaveWebAppUrl: (url: string) => void;
  onSyncWithSheet: (overrideUrl?: string) => Promise<void>;
  onTogglePlatform: (platformId: string) => void;
  onSaveAgentPrompts: (next: AgentPrompts) => void;
}

export function PlatformsAgentsView({
  platforms,
  agentPrompts,
  globalLangFilter,
  webAppUrl,
  connectionStatus,
  isSyncingSheet,
  onSaveWebAppUrl,
  onSyncWithSheet,
  onTogglePlatform,
  onSaveAgentPrompts,
}: PlatformsAgentsViewProps) {
  const [draftPrompts, setDraftPrompts] = useState<AgentPrompts>(agentPrompts);
  const [draftUrl, setDraftUrl] = useState<string>(webAppUrl);

  useEffect(() => {
    setDraftUrl(webAppUrl);
  }, [webAppUrl]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onSaveAgentPrompts(draftPrompts);
  };

  const handleSaveUrl = (e: FormEvent) => {
    e.preventDefault();
    onSaveWebAppUrl(draftUrl.trim());
  };

  const scopedPlatforms =
    globalLangFilter === 'Все'
      ? platforms
      : platforms.filter((p) => p.lang === globalLangFilter);

  const enabledCount = scopedPlatforms.filter((p) => p.enabled).length;
  const apiCount = scopedPlatforms.filter((p) => p.enabled && p.mode === 'API').length;
  const manualCount = scopedPlatforms.filter((p) => p.enabled && p.mode === 'Вручную').length;

  const isConnected = connectionStatus === 'connected' && Boolean(webAppUrl.trim());

  return (
    <div className="space-y-6">
      {/* 01. Google Sheets / Apps Script Web App Connection */}
      <form
        onSubmit={handleSaveUrl}
        className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-2.5">
            <Link2 className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">01.</span>
                Подключение к Google Таблице
              </h2>
              <p className="text-xs text-[#52575C] mt-0.5">
                Синхронизация очереди <span className="font-mono">zion_city_30_days_content_plan</span> и загрузка обложек в Google Диск (<span className="font-mono">ZION_CITY_Covers</span>)
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-ui-2xs font-medium rounded-full border whitespace-nowrap ${
              isConnected
                ? 'bg-[#047857]/10 text-[#047857] border-[#047857]/25'
                : 'bg-[#F6F4EF] text-[#52575C] border-[#D5CFC5]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isConnected
                  ? 'bg-[#047857]'
                  : connectionStatus === 'error'
                    ? 'bg-[#B42318]'
                    : 'bg-[#8B9299]'
              }`}
              aria-hidden="true"
            />
            {isConnected ? 'Подключено' : 'Не подключено'}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="webapp-url-input"
              className="block text-xs font-medium text-[#52575C] mb-1.5"
            >
              URL веб-приложения Apps Script (.../exec)
            </label>
            <input
              id="webapp-url-input"
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3 py-2 text-xs font-mono bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] placeholder:text-[#8B9299] focus:outline-none focus:border-[#181A1D]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Сохранить</span>
            </button>

            <button
              type="button"
              disabled={isSyncingSheet || !draftUrl.trim()}
              onClick={() => {
                const trimmed = draftUrl.trim();
                onSaveWebAppUrl(trimmed);
                void onSyncWithSheet(trimmed);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {isSyncingSheet ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A6F1D]" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
              )}
              <span>Синхронизировать с таблицей</span>
            </button>
          </div>
        </div>

        <p className="text-ui-2xs text-[#52575C]">
          Ссылка хранится локально в вашем браузере (<span className="font-mono">localStorage: zion_webapp_url</span>) и не зашивается в исходный код.
          {!webAppUrl.trim() && ' Без ссылки пульт работает в безопасном локальном демо-режиме.'}
        </p>
      </form>

      {/* 02. Platforms Matrix (15 active + 1 disabled) */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-2.5">
            <Globe className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">02.</span>
                Площадки публикации ({enabledCount} активных)
              </h2>
              <p className="text-xs text-[#52575C] mt-0.5">
                Активных: <span className="font-mono tabular-nums text-[#16181A]">{enabledCount}</span> · API:{' '}
                <span className="font-mono tabular-nums text-[#16181A]">{apiCount}</span> · Вручную:{' '}
                <span className="font-mono tabular-nums text-[#16181A]">{manualCount}</span>. Изменения сразу
                обновляют сетку адаптаций.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E2DC] bg-[#FCFBFA] text-xs font-medium text-[#52575C]">
                <th className="py-2.5 px-5 w-16">Вкл</th>
                <th className="py-2.5 px-4">Площадка</th>
                <th className="py-2.5 px-4">Язык</th>
                <th className="py-2.5 px-4">Режим</th>
                <th className="py-2.5 px-4">Формат</th>
                <th className="py-2.5 px-5 text-right">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E2DC] text-ui-sm">
              {scopedPlatforms.map((platform) => {
                const statusText = !platform.enabled
                  ? 'Выключен'
                  : platform.mode === 'API'
                    ? 'API OK'
                    : 'Вручную';

                return (
                  <tr
                    key={platform.id}
                    className={`hover:bg-[#F6F4EF]/70 transition-colors ${
                      !platform.enabled ? 'opacity-65' : ''
                    }`}
                  >
                    <td className="py-2.5 px-5">
                      <input
                        type="checkbox"
                        checked={platform.enabled}
                        onChange={() => onTogglePlatform(platform.id)}
                        aria-label={`Включить или отключить ${platform.name}`}
                        className="w-4 h-4 accent-[#181A1D] rounded border-[#D5CFC5]"
                      />
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#16181A]">
                      <a
                        href={platform.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-[#9A6F1D] transition-colors"
                      >
                        <span>{platform.name}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#52575C]" aria-hidden="true" />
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
      </section>

      {/* 03. 3 System Prompts for Agents */}
      <form
        onSubmit={handleSave}
        className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-2.5">
            <Bot className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">03.</span>
                Системные промпты агентов
              </h2>
              <p className="text-xs text-[#52575C] mt-0.5">
                Используются конвейером при генерации выпусков и адаптации под площадки RU / EN
              </p>
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Сохранить</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div>
            <label
              htmlFor="prompt-author"
              className="block text-xs font-semibold text-[#16181A] mb-1.5"
            >
              1. Автор (Мастер-статья RU)
            </label>
            <textarea
              id="prompt-author"
              rows={8}
              value={draftPrompts.author}
              onChange={(e) => setDraftPrompts((prev) => ({ ...prev, author: e.target.value }))}
              className="w-full px-3 py-2 text-xs leading-relaxed bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
            />
          </div>

          <div>
            <label
              htmlFor="prompt-editor"
              className="block text-xs font-semibold text-[#16181A] mb-1.5"
            >
              2. Редактор и Арт-директор (Хуки и обложки)
            </label>
            <textarea
              id="prompt-editor"
              rows={8}
              value={draftPrompts.editorArtDirector}
              onChange={(e) =>
                setDraftPrompts((prev) => ({ ...prev, editorArtDirector: e.target.value }))
              }
              className="w-full px-3 py-2 text-xs leading-relaxed bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
            />
          </div>

          <div>
            <label
              htmlFor="prompt-adapter"
              className="block text-xs font-semibold text-[#16181A] mb-1.5"
            >
              3. Адаптер RU/EN (Нарезка по площадкам)
            </label>
            <textarea
              id="prompt-adapter"
              rows={8}
              value={draftPrompts.adapterRuEn}
              onChange={(e) =>
                setDraftPrompts((prev) => ({ ...prev, adapterRuEn: e.target.value }))
              }
              className="w-full px-3 py-2 text-xs leading-relaxed bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] focus:outline-none focus:border-[#181A1D]"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
