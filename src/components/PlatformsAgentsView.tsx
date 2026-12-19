import { useState, type FormEvent } from 'react';
import { Bot, ExternalLink, Globe, Save } from 'lucide-react';
import type { AgentPrompts, PlatformConfig, PlatformLang } from '../types/pipeline';
import { StatusLabel } from './StatusLabel';

interface PlatformsAgentsViewProps {
  platforms: PlatformConfig[];
  agentPrompts: AgentPrompts;
  globalLangFilter: 'Все' | PlatformLang;
  onTogglePlatform: (platformId: string) => void;
  onSaveAgentPrompts: (next: AgentPrompts) => void;
}

export function PlatformsAgentsView({
  platforms,
  agentPrompts,
  globalLangFilter,
  onTogglePlatform,
  onSaveAgentPrompts,
}: PlatformsAgentsViewProps) {
  const [draftPrompts, setDraftPrompts] = useState<AgentPrompts>(agentPrompts);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onSaveAgentPrompts(draftPrompts);
  };

  const scopedPlatforms =
    globalLangFilter === 'Все'
      ? platforms
      : platforms.filter((p) => p.lang === globalLangFilter);

  const enabledCount = scopedPlatforms.filter((p) => p.enabled).length;
  const apiCount = scopedPlatforms.filter((p) => p.enabled && p.mode === 'API').length;
  const manualCount = scopedPlatforms.filter((p) => p.enabled && p.mode === 'Вручную').length;

  return (
    <div className="space-y-6">
      {/* 01. 13 Platforms Matrix */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-2.5">
            <Globe className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">01.</span>
                Площадки публикации ({scopedPlatforms.length})
              </h2>
              <p className="text-xs text-[#52575C] mt-0.5">
                Включено: <span className="font-mono tabular-nums text-[#16181A]">{enabledCount}</span> · API:{' '}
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
                  ? 'Отключена'
                  : platform.mode === 'API'
                    ? 'API OK'
                    : 'Вручную';

                return (
                  <tr
                    key={platform.id}
                    className={`hover:bg-[#F6F4EF]/70 transition-colors ${
                      !platform.enabled ? 'opacity-60' : ''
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
                    <td className="py-2.5 px-4 text-[#52575C]">{platform.mode}</td>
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

      {/* 02. 3 System Prompts for Agents */}
      <form
        onSubmit={handleSave}
        className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-2.5">
            <Bot className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-ui-lg font-semibold text-[#16181A]">
                <span className="font-mono text-[#9A6F1D] mr-1.5">02.</span>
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
