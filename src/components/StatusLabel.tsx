import { AlertCircle, CheckCircle2, Clock, FileText, PauseCircle, Send } from 'lucide-react';
import type { ArticleStatus, PlatformDeliveryStatus } from '../types/pipeline';

interface StatusLabelProps {
  status:
    | ArticleStatus
    | PlatformDeliveryStatus
    | 'API OK'
    | 'Вручную'
    | 'Отключена'
    | 'Выключен';
  className?: string;
}

export function StatusLabel({ status, className = '' }: StatusLabelProps) {
  switch (status) {
    case 'Опубликовано':
    case 'API OK':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#047857]/25 bg-[#047857]/[0.06] text-ui-2xs font-medium text-[#047857] whitespace-nowrap shrink-0 ${className}`}
        >
          <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'К публикации':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#16181A]/20 bg-[#16181A]/[0.05] text-ui-2xs font-medium text-[#16181A] whitespace-nowrap shrink-0 ${className}`}
        >
          <Send className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Ждёт обложку':
    case 'Нужна проверка':
    case 'Вручную':
    case 'Ожидает':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#9A6F1D]/30 bg-[#9A6F1D]/[0.07] text-ui-2xs font-medium text-[#9A6F1D] whitespace-nowrap shrink-0 ${className}`}
        >
          <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Ошибка':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#B42318]/30 bg-[#B42318]/[0.06] text-ui-2xs font-medium text-[#B42318] whitespace-nowrap shrink-0 ${className}`}
        >
          <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Отключена':
    case 'Выключен':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#E2DDD4] bg-[#F6F4EF] text-ui-2xs font-medium text-[#52575C] whitespace-nowrap shrink-0 ${className}`}
        >
          <PauseCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Новая':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#E2DDD4] bg-[#FCFBFA] text-ui-2xs font-medium text-[#52575C] whitespace-nowrap shrink-0 ${className}`}
        >
          <FileText className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
  }
}
