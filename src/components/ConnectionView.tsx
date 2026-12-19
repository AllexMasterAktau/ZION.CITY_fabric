import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Link2,
  Loader2,
  PlugZap,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { SheetConnectionStatus } from './PlatformsAgentsView';

interface ConnectionViewProps {
  webAppUrl: string;
  connectionStatus: SheetConnectionStatus;
  connectionError: string;
  isSyncingSheet: boolean;
  onSaveAndCheck: (url: string) => Promise<void>;
  onSyncWithSheet: (overrideUrl?: string) => Promise<void>;
  onClearWebAppUrl: () => void;
}

export function ConnectionView({
  webAppUrl,
  connectionStatus,
  connectionError,
  isSyncingSheet,
  onSaveAndCheck,
  onSyncWithSheet,
  onClearWebAppUrl,
}: ConnectionViewProps) {
  const [draftUrl, setDraftUrl] = useState(webAppUrl);

  useEffect(() => {
    setDraftUrl(webAppUrl);
  }, [webAppUrl]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSaveAndCheck(draftUrl.trim());
  };

  const isConnected = connectionStatus === 'connected' && Boolean(webAppUrl.trim());
  const isError = connectionStatus === 'error' && Boolean(connectionError);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Main Connection Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5E2DC]">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FCFBFA] border border-[#E2DDD4] flex items-center justify-center shrink-0">
              <PlugZap className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#16181A]">
                Подключение Google Apps Script
              </h2>
              <p className="text-ui-sm text-[#52575C] mt-0.5 leading-relaxed">
                Живая синхронизация очереди (<span className="font-mono">zion_city_30_days_content_plan</span>),
                загрузка обложек на Google Диск (<span className="font-mono">ZION_CITY_Covers</span>) и
                публикация по API.
              </p>
            </div>
          </div>

          {/* Clear Russian Connection Status */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full border whitespace-nowrap shrink-0 ${
              isConnected
                ? 'bg-[#047857]/10 text-[#047857] border-[#047857]/25'
                : isError
                  ? 'bg-[#B42318]/10 text-[#B42318] border-[#B42318]/30'
                  : 'bg-[#F6F4EF] text-[#52575C] border-[#D5CFC5]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected
                  ? 'bg-[#047857]'
                  : isError
                    ? 'bg-[#B42318]'
                    : 'bg-[#8B9299]'
              }`}
              aria-hidden="true"
            />
            {isConnected ? 'Подключено' : isError ? 'Ошибка подключения' : 'Не подключено'}
          </span>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="connection-webapp-url"
            className="block text-xs font-semibold text-[#16181A]"
          >
            URL веб-приложения Google Apps Script (/exec)
          </label>
          <input
            id="connection-webapp-url"
            type="url"
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FCFBFA] border border-[#E2DDD4] rounded-lg text-[#16181A] placeholder:text-[#8B9299] focus:outline-none focus:border-[#181A1D]"
          />
          <p className="text-ui-2xs text-[#52575C]">
            Сохраняется локально в вашем браузере (<span className="font-mono">localStorage: zion_webapp_url</span>) и не зашивается в код приложения.
          </p>
        </div>

        {/* Status Feedback Box */}
        {isError ? (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-[#B42318]/8 border border-[#B42318]/30 flex items-start gap-2.5 text-xs text-[#B42318]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 break-words">
              <span className="font-semibold">Ошибка: </span>
              <span>{connectionError}</span>
            </div>
          </div>
        ) : isConnected ? (
          <div className="p-3.5 rounded-lg bg-[#047857]/8 border border-[#047857]/25 flex items-center gap-2.5 text-xs text-[#047857]">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Подключено — веб-приложение Apps Script отвечает и готово к синхронизации.</span>
          </div>
        ) : (
          <div className="p-3.5 rounded-lg bg-[#C89B3C]/10 border border-[#C89B3C]/45 flex items-center gap-2.5 text-xs text-[#9A6F1D]">
            <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Не подключено — вставьте ссылку /exec и нажмите «Сохранить и проверить».</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={isSyncingSheet}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#181A1D] hover:bg-[#2B2F35] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {isSyncingSheet ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C89B3C]" aria-hidden="true" />
              ) : (
                <Check className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
              )}
              <span>Сохранить и проверить</span>
            </button>

            <button
              type="button"
              disabled={isSyncingSheet || !draftUrl.trim()}
              onClick={() => void onSyncWithSheet(draftUrl.trim())}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#16181A] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#F6F4EF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {isSyncingSheet ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A6F1D]" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
              )}
              <span>Синхронизировать с таблицей</span>
            </button>
          </div>

          {webAppUrl.trim() && (
            <button
              type="button"
              onClick={() => {
                setDraftUrl('');
                onClearWebAppUrl();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B42318] bg-[#FFFFFF] border border-[#D5CFC5] hover:bg-[#B42318]/8 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Отключить</span>
            </button>
          )}
        </div>
      </form>

      {/* Protocol Reference Card */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 space-y-3">
        <h3 className="text-ui-lg font-semibold text-[#16181A]">
          <span className="font-mono text-[#9A6F1D] mr-1.5">01.</span>
          Что отправляет пульт на URL /exec
        </h3>
        <div className="divide-y divide-[#E5E2DC] text-xs">
          <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-medium text-[#16181A]">Синхронизация очереди</span>
            <code className="font-mono text-[#52575C] bg-[#FCFBFA] border border-[#E2DDD4] px-2 py-0.5 rounded">
              GET /exec → {'{ ok: true, articles: [...] }'}
            </code>
          </div>
          <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-medium text-[#16181A]">Загрузка обложки на Диск</span>
            <code className="font-mono text-[#52575C] bg-[#FCFBFA] border border-[#E2DDD4] px-2 py-0.5 rounded">
              POST text/plain · {'{ action: "uploadCover", articleId, fileName, mimeType, base64Data, isPrimary }'}
            </code>
          </div>
          <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-medium text-[#16181A]">Публикация выпуска (API)</span>
            <code className="font-mono text-[#52575C] bg-[#FCFBFA] border border-[#E2DDD4] px-2 py-0.5 rounded">
              POST text/plain · {'{ action: "publish" }'}
            </code>
          </div>
        </div>
      </section>
    </div>
  );
}
