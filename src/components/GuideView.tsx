import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ImagePlus,
  KeyRound,
  ListPlus,
  Rocket,
  Send,
} from 'lucide-react';
import type { NavSection } from '../types/pipeline';

interface GuideViewProps {
  hasArticles: boolean;
  onNavigate: (section: NavSection) => void;
}

export function GuideView({ hasArticles, onNavigate }: GuideViewProps) {
  const steps: {
    num: string;
    title: string;
    Icon: typeof Rocket;
    text: string;
    actionLabel?: string;
    targetSection?: NavSection;
    disabled?: boolean;
  }[] = [
    {
      num: '01.',
      title: 'С чего начать (первый запуск)',
      Icon: Rocket,
      text: 'Нажмите «Очистить данные» в правом верхнем углу дашборда «Обзор и статистика», чтобы убрать тестовые статьи. Затем откройте раздел «Площадки и агенты» и убедитесь, что галочками отмечены нужные каналы из 15 активных (8 API: Google Blogger, Discord, Bluesky, Mastodon, Facebook, Dev.to, Telegraph, Tumblr; 7 вручную: Habr, Пикабу, Reddit, Medium, Substack, X (Twitter), Product Hunt; LinkedIn выключен).',
      actionLabel: 'Проверить площадки',
      targetSection: 'platforms',
    },
    {
      num: '02.',
      title: 'Как добавить задание (тему статьи)',
      Icon: ListPlus,
      text: 'Перейдите в раздел «Очередь тем». Заполните поля «Тема статьи», «Ключевая боль / тезис», «Целевая ссылка» (по умолчанию стоит https://zioncity.app) и дату выхода. Нажмите «Добавить» (или «Добавить + ИИ-генерация», если подключён ключ Gemini).',
      actionLabel: 'Перейти в очередь тем',
      targetSection: 'queue',
    },
    {
      num: '03.',
      title: 'Обложки и SEO / GEO оптимизация',
      Icon: ImagePlus,
      text: 'Откройте выпуск в «Карточке статьи». Скопируйте готовые промпты (16:9, 1:1, 4:5 или вариант без текста) для ChatGPT / Google AI Studio, загрузите до 6 картинок в зону справа и отметьте звёздочкой главную обложку. В блоке «06. SEO / GEO оптимизация» скопируйте главный запрос (RU/EN), короткий ответ TL;DR для ИИ-поисковиков, блок FAQ (3–4 вопроса) и Alt-описания обложек.',
      actionLabel: hasArticles ? 'Открыть карточку статьи' : 'Сначала добавьте тему',
      targetSection: hasArticles ? 'article' : 'queue',
    },
    {
      num: '04.',
      title: 'Проверки Humanizer, Анти-бан и публикация',
      Icon: Send,
      text: 'В блоке «02. Мастер-статья (RU)» нажмите «Проверить на следы ИИ» (Humanizer) — инструмент локально подсветит стоп-фразы, посчитает длинные тире «—» и подскажет замены. Затем проверьте индикатор «05. Анти-бан (Compliance Check)»: если риск выше 3/10, автопубликация блокируется предупреждением. После проверки запустите автопостинг для 8 API-площадок (Google Blogger, Discord, Bluesky, Mastodon, Facebook, Dev.to, Telegraph, Tumblr). Для 7 ручных площадок (Habr, Пикабу, Reddit, Medium, Substack, X (Twitter), Product Hunt) нажмите «Копировать текст», опубликуйте со своего аккаунта и нажмите «Отметить вручную».',
      actionLabel: hasArticles ? 'Перейти к адаптациям' : 'Создать выпуск',
      targetSection: hasArticles ? 'article' : 'queue',
    },
    {
      num: '05.',
      title: 'Подключение Google Таблицы (/exec) и ключи агентов',
      Icon: KeyRound,
      text: 'Чтобы включить живую синхронизацию с таблицей zion_city_30_days_content_plan и загрузку обложек в Google Диск (ZION_CITY_Covers), вставьте URL веб-приложения Apps Script (заканчивается на /exec) в разделе «Площадки и агенты» → блок «01. Подключение к Google Таблице» и нажмите «Сохранить». Ссылка хранится только в вашем браузере (localStorage: zion_webapp_url). Системные промпты 3 агентов редактируются там же ниже, а реальные API-ключи (Gemini, Google Blogger, Discord Webhook и др.) хранятся в PropertiesService Apps Script или в .env / Secrets.',
      actionLabel: 'Подключить Google Таблицу',
      targetSection: 'platforms',
    },
    {
      num: '06.',
      title: 'Как следить за статистикой',
      Icon: BarChart3,
      text: 'В разделе «Обзор и статистика» отображаются 4 главных счётчика (статьи, опубликованные посты, успех доставки API и количество постов, ждущих ручного посева), график за 7 дней «API vs Вручную» и текущий статус каждой из 15 активных площадок (и выключенного LinkedIn).',
      actionLabel: 'Открыть статистику',
      targetSection: 'overview',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#FCFBFA] border border-[#E2DDD4] flex items-center justify-center shrink-0">
          <BookOpen className="w-4 h-4 text-[#9A6F1D]" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#16181A]">
            Инструкция по работе с пультом ZION.CITY
          </h2>
          <p className="text-ui-sm text-[#52575C] mt-1 leading-relaxed">
            Пошаговый порядок ежедневного выпуска: от новой темы, проверок Humanizer / Анти-бан и
            блока SEO/GEO до автопостинга на 8 API-каналах и ручного посева на 7 площадках.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {steps.map(({ num, title, Icon, text, actionLabel, targetSection }) => (
          <section
            key={num}
            className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-[12px] p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start gap-2.5 mb-3">
                <Icon className="w-4 h-4 text-[#9A6F1D] mt-0.5 shrink-0" aria-hidden="true" />
                <h3 className="text-ui-lg font-semibold text-[#16181A] leading-snug">
                  <span className="font-mono text-[#9A6F1D] mr-1.5">{num}</span>
                  {title}
                </h3>
              </div>
              <p className="text-ui-sm leading-relaxed text-[#52575C]">{text}</p>
            </div>

            {actionLabel && targetSection && (
              <div className="mt-4 pt-3 border-t border-[#E5E2DC]">
                <button
                  type="button"
                  onClick={() => onNavigate(targetSection)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16181A] bg-[#FCFBFA] border border-[#D5CFC5] hover:bg-[#F6F4EF] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>{actionLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#9A6F1D]" aria-hidden="true" />
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
