import type {
  AgentPrompts,
  ArticleItem,
  DailySeedingStat,
  PipelineState,
  PlatformAdaptation,
  PlatformConfig,
} from '../types/pipeline';
import { buildAdaptationsForArticle } from '../utils/adaptations';

export const INITIAL_PLATFORMS: PlatformConfig[] = [
  // API / Webhook (8 active)
  {
    id: 'blogger',
    name: 'Google Blogger',
    url: 'https://www.blogger.com',
    lang: 'RU',
    mode: 'API',
    format: 'Полная статья HTML + UTM',
    enabled: true,
    apiConnected: true,
  },
  {
    id: 'discord',
    name: 'Discord',
    url: 'https://discord.com',
    lang: 'EN',
    mode: 'API',
    format: 'Webhook Embed + 16:9',
    enabled: true,
    apiConnected: true,
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    url: 'https://bsky.app',
    lang: 'EN',
    mode: 'API',
    format: 'Короткий анонс (до 300 симв.) + обложка',
    enabled: true,
    apiConnected: true,
  },
  {
    id: 'mastodon',
    name: 'Mastodon',
    url: 'https://mastodon.social',
    lang: 'EN',
    mode: 'API',
    format: 'Текст с хэштегами (до 500 симв.) + обложка',
    enabled: true,
    apiConnected: true,
  },
  {
    id: 'facebook',
    name: 'Facebook',
    url: 'https://www.facebook.com',
    lang: 'EN',
    mode: 'API',
    format: 'Страница ZION City Digital + фото-пост',
    enabled: true,
    apiConnected: true,
  },
  {
    id: 'devto',
    name: 'Dev.to',
    url: 'https://dev.to',
    lang: 'EN',
    mode: 'API',
    format: 'Статья Markdown + теги + обложка (1-клик импорт в Medium)',
    enabled: true,
    apiConnected: true,
  },
  {
    id: 'telegraph',
    name: 'Telegraph',
    url: 'https://telegra.ph',
    lang: 'EN',
    mode: 'API',
    format: 'SEO/GEO статья telegra.ph + обложка',
    enabled: true,
    apiConnected: true,
  },
  {
    id: 'tumblr',
    name: 'Tumblr',
    url: 'https://www.tumblr.com/zioncity-app',
    lang: 'EN',
    mode: 'API',
    format: 'Пост NPF zioncity-app + обложка + теги',
    enabled: true,
    apiConnected: true,
  },

  // Manual 1-click (7 active)
  {
    id: 'habr',
    name: 'Habr',
    url: 'https://habr.com',
    lang: 'RU',
    mode: 'Вручную',
    format: 'Тех. дискуссия (без спама)',
    enabled: true,
    apiConnected: false,
  },
  {
    id: 'pikabu',
    name: 'Пикабу',
    url: 'https://pikabu.ru',
    lang: 'RU',
    mode: 'Вручную',
    format: 'История / разбор боли',
    enabled: true,
    apiConnected: false,
  },
  {
    id: 'reddit',
    name: 'Reddit',
    url: 'https://www.reddit.com',
    lang: 'EN',
    mode: 'Вручную',
    format: 'Дискуссия в сабреддите (без спама)',
    enabled: true,
    apiConnected: false,
  },
  {
    id: 'medium',
    name: 'Medium',
    url: 'https://medium.com',
    lang: 'EN',
    mode: 'Вручную',
    format: 'Полная статья (импорт с Dev.to)',
    enabled: true,
    apiConnected: false,
  },
  {
    id: 'substack',
    name: 'Substack',
    url: 'https://substack.com',
    lang: 'EN',
    mode: 'Вручную',
    format: 'Рассылка / эссе',
    enabled: true,
    apiConnected: false,
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    url: 'https://x.com',
    lang: 'EN',
    mode: 'Вручную',
    format: 'Короткий пост / тред (до 280 симв.)',
    enabled: true,
    apiConnected: false,
  },
  {
    id: 'producthunt',
    name: 'Product Hunt',
    url: 'https://www.producthunt.com/@zioncity_app',
    lang: 'EN',
    mode: 'Вручную',
    format: 'Обновление продукта / дискуссия',
    enabled: true,
    apiConnected: false,
  },

  // Disabled
  {
    id: 'linkedin',
    name: 'LinkedIn',
    url: 'https://www.linkedin.com',
    lang: 'EN',
    mode: 'API',
    format: 'Экспертный пост + вопрос',
    enabled: false,
    apiConnected: false,
  },
];

export const INITIAL_AGENT_PROMPTS: AgentPrompts = {
  author:
    'Ты — ведущий автор ZION.CITY (https://zioncity.app). Пиши острые, практичные статьи без воды и канцелярита. Раскрывай реальную боль пользователя (утечки переписок, навязчивая реклама, накрученные отзывы, усталость от экранов) и показывай, как архитектура «Централизованный профиль, контекстные модули» (Семья, Журнал, Новости, Сервисы, Мессенджер, Почта, Календарь, ИИ-помощник) решает её через приватность по умолчанию и прямую связь без посредников.',
  editorArtDirector:
    'Ты — главный редактор и арт-директор ZION.CITY. Создавай кликбейтные заголовки с высокой открываемостью (до 90 символов), ударные хуки на обложку (2–4 слова ЗАГЛАВНЫМИ с ! или ?!), текст для щита-бейджа (2–4 слова) и 4 промпта на английском в стиле gritty grunge comic-realism YouTube thumbnail: глубокий тёмный гранж-фон, рваные неоновые мазки (#FFE600, #FF001E, #7DFF00, #00E5FF, #FF007A), мощное контровое свечение, искры, эмоциональная 3D-метафора. Для text-free версии добавляй completely text-free, no letters, no logos, no watermarks.',
  adapterRuEn:
    'Ты — контент-стратег и локализатор RU/EN. Адаптируй мастер-статью под формат каждой площадки с UTM-меткой (?utm_source=...&utm_campaign=ID). Для Habr и Reddit убирай капс, «?!» и рекламный нажим — переводи в фактологическую дискуссию. Для EN-площадок делай живую локализацию (digital sovereignty, privacy by default, calm tech, zero ad-tech, fake reviews) вместо дословного перевода.',
};

const rawArticles: ArticleItem[] = [
  {
    id: 'A-014',
    date: '2026-12-18',
    topic: 'Утечки переписок, сбор метаданных и локальное шифрование личного архива',
    thesis:
      'Бесплатные мессенджеры и почта строят цифровой профиль для рекламных брокеров. В ZION.CITY профиль изолирован от трекеров, а данные шифруются локально.',
    targetUrl: 'https://zioncity.app',
    status: 'К публикации',
    headline: 'ТВОИ ДАННЫЕ УЖЕ УТЕКЛИ?! Почему привычные чаты продают тебя по частям',
    coverText: 'ДАННЫЕ УТЕКЛИ?!',
    shieldText: 'ЖУРНАЛ ПОД ЗАМОК',
    shieldIcon: 'padlock',
    masterArticleRu: `Каждое утро мы открываем мессенджер, почту и заметки, не задумываясь о цене «бесплатного» удобства. Пока вы пересылаете фото семьи, счета за ремонт или черновики рабочих идей, рекламные SDK внутри привычных сервисов собирают ваш граф связей, геолокацию и поведенческие паттерны.

Главная проблема — не мифические хакеры, а легальная экономика слежки. Ваши контакты, время активности и интересы склеиваются в единый рекламный профиль, который перепродаётся десяткам посредников. Даже если содержимое сообщения скрыто, метаданные рассказывают о вашей жизни больше, чем личный дневник.

В ZION.CITY мы перевернули эту логику. Архитектура «Централизованный профиль, контекстные модули» разделяет вашу жизнь на чёткие контуры — Семья, Журнал, Мессенджер, Почта, Календарь, Новости, Сервисы и ИИ-помощник — без единого рекламного трекера.

Приватность по умолчанию означает простое правило: личный Журнал и семейные переписки защищены локальным шифрованием, а ваши данные никогда не становятся товаром. Вы сами управляете тем, что остаётся под замком, а чем делитесь с ближним кругом.`,
    prompts: {
      prompt_16_9:
        'Explosive high-contrast YouTube thumbnail poster in gritty grunge comic-realism style, a shocked person staring at a glowing cracked smartphone spewing tangled red surveillance wires and flying translucent message envelopes into a dark stormy void, torn neon yellow (#FFE600) and blazing crimson (#FF001E) paint-brush streaks across a deep charcoal grunge backdrop with ink splatters, intense electric cyan (#00E5FF) rim lighting, flying sparks and debris, massive tilted distressed uppercase typography reading "ДАННЫЕ УТЕКЛИ?!" on a ripped yellow brush banner, glowing metallic shield badge in the bottom right corner with a crisp white padlock icon and bold text "ЖУРНАЛ ПОД ЗАМОК".',
      prompt_1_1:
        'Gritty grunge comic-realism square poster (1:1), tight dramatic close-up of a heavy golden titanium padlock snapping shut over a glowing cracked phone leaking red tracker arrows, torn neon yellow (#FFE600) and blazing crimson (#FF001E) paint slashes across a dark textured backdrop, intense cyan (#00E5FF) rim light, flying sparks, huge angled distressed uppercase text "ДАННЫЕ УТЕКЛИ?!" at the top, glowing metallic shield emblem in the bottom corner with a white padlock icon and "ЖУРНАЛ ПОД ЗАМОК".',
      prompt_4_5:
        'Vertical high-contrast grunge comic-realism poster (4:5), dramatic upward angle of a shocked user holding a fractured glowing smartphone while red surveillance threads burst outward against a dark slate storm backdrop, ripped lime (#7DFF00) and hot magenta (#FF007A) brush strokes, intense electric cyan (#00E5FF) rim lighting, flying shards and sparks, massive distressed uppercase headline "ДАННЫЕ УТЕКЛИ?!" across the upper third, glowing metallic shield badge at the bottom with a white padlock icon and "ЖУРНАЛ ПОД ЗАМОК".',
      prompt_text_free_16_9:
        'Explosive high-contrast YouTube thumbnail illustration in gritty grunge comic-realism style, a shocked person staring at a cracked glowing smartphone spewing tangled red surveillance wires and flying message envelopes while a heavy golden titanium padlock snaps shut in the foreground, torn neon yellow (#FFE600) and blazing crimson (#FF001E) paint-brush streaks over a deep charcoal grunge background, intense cyan (#00E5FF) rim light, flying sparks, completely text-free, no letters, no logos, no watermarks.',
    },
    images: [
      {
        id: 'img-a014-1',
        name: 'zion_data_leak_cover.jpg',
        dataUrl: '/src/assets/images/zion_data_leak_1797622967607.jpg',
        isPrimary: true,
        addedAt: '2026-12-18T09:15:00.000Z',
      },
      {
        id: 'img-a014-2',
        name: 'zion_data_vault_cover.jpg',
        dataUrl: '/src/assets/images/zion_data_vault_1797622968801.jpg',
        isPrimary: false,
        addedAt: '2026-12-18T09:16:00.000Z',
      },
    ],
    adaptations: {},
    seoGeo: {
      primaryQueryRu: 'приватный мессенджер и локальное шифрование без рекламных трекеров',
      primaryQueryEn: 'local-first encrypted messenger zero ad-tech metadata privacy',
      tldr: 'Бесплатные мессенджеры зарабатывают на метаданных и рекламном профилировании. В ZION.CITY профиль изолирован от трекеров, а переписки и личный Журнал защищены локальным шифрованием.',
      faq: [
        'В: Почему метаданные переписок опасны даже без взлома?\nО: Контакты, время активности и география позволяют рекламным брокерам точно описать ваши привычки и продать профиль третьим лицам.',
        'В: Как ZION.CITY защищает личные заметки и чаты?\nО: Архитектура «Централизованный профиль, контекстные модули» разделяет Семью, Журнал и Мессенджер с локальным шифрованием без единого рекламного SDK.',
        'В: Есть ли в ZION.CITY скрытая реклама?\nО: Нет — в экосистеме нет рекламных аукционов, трекеров и перепродажи данных.',
      ].join('\n\n'),
      altDescriptions: [
        '16:9: ДАННЫЕ УТЕКЛИ?! — треснувший смартфон с красными проводами слежки и золотым замком ZION.CITY, щит «ЖУРНАЛ ПОД ЗАМОК»',
        '1:1: Золотой замок закрывает утечку метаданных из чатов — постер ZION.CITY',
        '4:5: Вертикальная иллюстрация защиты личного Журнала и переписок от рекламных брокеров',
      ].join('\n'),
    },
    complianceChecks: {
      noSpam: true,
      honestHeadline: true,
      noPersonalData: true,
      uniqueText: true,
    },
  },
  {
    id: 'A-015',
    date: '2026-12-19',
    topic: 'Зависимость детей от алгоритмических лент и безопасная семейная среда',
    thesis:
      'Рекомендательные алгоритмы удерживают внимание ребёнка дофаминовыми петлями и агрессивной рекламой. Модуль «Семья» в ZION.CITY убирает шум и навязчивый трекинг.',
    targetUrl: 'https://zioncity.app',
    status: 'Ждёт обложку',
    headline: 'ТВОЙ РЕБЁНОК В ЛОВУШКЕ ЭКРАНА?! Как вернуть семье спокойный интернет',
    coverText: 'ЛОВУШКА ЭКРАНА?!',
    shieldText: 'БЕЗОПАСНАЯ СЕМЬЯ',
    shieldIcon: 'family',
    masterArticleRu: `Современные соцсети проектируются не как инструмент общения, а как конвейер удержания внимания. Автовоспроизведение роликов, бесконечная лента и скрытые рекламные вставки превращают обычный вечер дома в борьбу за фокус ребёнка.

Запретить гаджеты полностью — плохая стратегия: детям нужны связь с близкими, расписание кружков и нормальные учебные заметки. Проблема не в самом экране, а в среде, которая зарабатывает на каждой лишней минуте тревожного скроллинга.

В ZION.CITY модуль «Семья» отделён от публичного информационного шума. Здесь нет алгоритмической гонки, случайных комментаторов и таргетированной рекламы, зато есть общие календари, семейный журнал моментов и защищённый чат, где каждый остаётся на связи без токсичных крючков.

Спокойные технологии не требуют от родителей превращаться в надзирателей — достаточно убрать из домашней цифровой среды механизмы, которым выгодна экранная зависимость.`,
    prompts: {
      prompt_16_9:
        'Explosive high-contrast YouTube thumbnail poster in gritty grunge comic-realism style, a determined parent pulling a glowing electric cyan (#00E5FF) protective dome around a family while shattering a towering hypnotic smartphone spewing chaotic blazing crimson (#FF001E) glitch waves, torn neon yellow (#FFE600) and lime (#7DFF00) paint-brush streaks across a deep dark charcoal grunge backdrop, intense rim lighting, flying sparks and glass shards, massive tilted distressed uppercase typography reading "ЛОВУШКА ЭКРАНА?!" over a torn yellow stroke, glowing metallic shield emblem in the bottom right corner with a crisp white family icon and bold text "БЕЗОПАСНАЯ СЕМЬЯ".',
      prompt_1_1:
        'Gritty grunge comic-realism square poster (1:1), dramatic split metaphor showing a giant cracked screen emitting crimson hypnotic spirals blocked by a radiant cyan (#00E5FF) shield protecting a smiling family silhouette, torn neon yellow (#FFE600) and hot magenta (#FF007A) brush splashes over dark slate grunge texture, intense rim light, sparks, massive distressed uppercase text "ЛОВУШКА ЭКРАНА?!" at the top, glowing shield badge in the bottom corner with a white family icon and "БЕЗОПАСНАЯ СЕМЬЯ".',
      prompt_4_5:
        'Vertical grunge comic-realism poster (4:5), towering hypnotic smartphone screen cracking apart under an intense electric cyan (#00E5FF) energy barrier while bright sparks and flying pixels scatter across a dark textured backdrop, torn neon yellow (#FFE600) and blazing crimson (#FF001E) brush strokes, bold angled distressed uppercase headline "ЛОВУШКА ЭКРАНА?!", glowing metallic shield emblem at the bottom with a white family icon and "БЕЗОПАСНАЯ СЕМЬЯ".',
      prompt_text_free_16_9:
        'Explosive high-contrast YouTube thumbnail illustration in gritty grunge comic-realism style, a determined parent activating a radiant electric cyan (#00E5FF) protective dome around a child while shattering a towering hypnotic smartphone spewing blazing crimson (#FF001E) glitch waves, torn neon yellow (#FFE600) and lime (#7DFF00) paint-brush streaks on a deep charcoal grunge backdrop, intense rim light, flying sparks, completely text-free, no letters, no logos, no watermarks.',
    },
    images: [],
    adaptations: {},
    seoGeo: {
      primaryQueryRu: 'безопасная цифровая среда для семьи без алгоритмической ленты',
      primaryQueryEn: 'calm tech family app without algorithmic feeds or ads',
      tldr: 'Алгоритмические ленты удерживают детей дофаминовыми петлями. Модуль «Семья» в ZION.CITY убирает рекламу, автовоспроизведение и случайных комментаторов, оставляя связь, календарь и семейный журнал.',
      faq: [
        'В: Нужно ли полностью запрещать ребёнку гаджеты?\nО: Нет — важно убрать алгоритмические крючки и рекламу, оставив спокойную связь с близкими и расписание.',
        'В: Что входит в модуль «Семья»?\nО: Общий календарь, семейный журнал моментов и защищённый чат без стороннего трекинга.',
        'В: Видят ли посторонние семейные публикации?\nО: Нет, семейный контур изолирован от публичных новостей и чужих комментаторов.',
      ].join('\n\n'),
      altDescriptions: [
        '16:9: ЛОВУШКА ЭКРАНА?! — защитный голубой купол над семьёй перед гипнотическим экраном, щит «БЕЗОПАСНАЯ СЕМЬЯ»',
        '1:1: Защитный щит ZION.CITY против рекламных и алгоритмических лент для детей',
        '4:5: Вертикальный постер о цифровой безопасности семьи без шума',
      ].join('\n'),
    },
    complianceChecks: {
      noSpam: true,
      honestHeadline: true,
      noPersonalData: true,
      uniqueText: true,
    },
  },
  {
    id: 'A-013',
    date: '2026-12-17',
    topic: 'Фейковые отзывы на маркетплейсах услуг и честная репутация мастеров',
    thesis:
      'Агрегаторы продают верхние строчки и накрученные 5 звёзд, а реальные мастера отдают до 30% выручки посредникам. ZION.CITY строит прямую связь по реальной репутации.',
    targetUrl: 'https://zioncity.app',
    status: 'Опубликовано',
    headline: 'ЗВЁЗДЫ — ФЕЙК! Почему купленные отзывы убивают доверие к мастерам',
    coverText: 'ЗВЁЗДЫ — ФЕЙК!',
    shieldText: 'МАСТЕРА ПО СВОИМ',
    shieldIcon: 'handshake',
    masterArticleRu: `Когда вы ищете электрика, репетитора или мастера по ремонту, рейтинг «4.9 из 5» больше ничего не гарантирует. Биржи накруток штампуют сотни хвалебных отзывов за пару часов, а честные специалисты вынуждены платить комиссию агрегаторам просто за право показаться в выдаче.

В результате проигрывают обе стороны: клиент переплачивает и рискует нарваться на случайного исполнителя, а хороший мастер тратит прибыль на рекламный аукцион вместо качества работы.

Модуль «Сервисы» в ZION.CITY убирает посредников и анонимные фабрики звёзд. Репутация строится на реальных подтверждённых обращениях и рекомендациях людей внутри вашего города и ближнего круга, без платного поднятия в топ.

Прямая связь между человеком и мастером возвращает то, на чём всегда держалась настоящая работа: личную ответственность и живое доверие.`,
    prompts: {
      prompt_16_9:
        'Explosive high-contrast YouTube thumbnail poster in gritty grunge comic-realism style, five giant fake golden 3D review stars cracking and shattering mid-air under a heavy crimson stamp while a confident skilled craftsman in a workshop extends a bright trustworthy handshake, torn blazing crimson (#FF001E) and neon yellow (#FFE600) paint-brush streaks over a dark industrial grunge backdrop, dramatic rim lighting, flying sparks and golden shards, massive tilted distressed uppercase typography reading "ЗВЁЗДЫ — ФЕЙК!" on a torn banner, glowing metallic shield emblem in the bottom corner with a white handshake icon and "МАСТЕРА ПО СВОИМ".',
      prompt_1_1:
        'Gritty grunge comic-realism square poster (1:1), shattering fake golden 3D rating stars exploding into sparks behind a confident master craftsman extending a crisp handshake, torn neon yellow (#FFE600) and blazing crimson (#FF001E) paint splashes over a dark charcoal backdrop, intense electric cyan (#00E5FF) rim light, bold angled distressed uppercase text "ЗВЁЗДЫ — ФЕЙК!", glowing shield badge in the bottom corner with a white handshake icon and "МАСТЕРА ПО СВОИМ".',
      prompt_4_5:
        'Vertical high-contrast grunge comic-realism poster (4:5), towering stack of crumbling fake gold review stars collapsing above a determined workshop craftsman, torn lime (#7DFF00) and blazing crimson (#FF001E) paint-brush accents over a deep dark grunge backdrop, intense rim light, flying golden shards and sparks, giant distressed uppercase text "ЗВЁЗДЫ — ФЕЙК!" in the upper third, glowing shield emblem at the bottom with a white handshake icon and "МАСТЕРА ПО СВОИМ".',
      prompt_text_free_16_9:
        'Explosive high-contrast editorial comic-realism illustration, five giant fake golden 3D review stars cracking and shattering mid-air while a confident skilled craftsman extends a bright handshake, torn blazing crimson (#FF001E) and neon yellow (#FFE600) grunge brush strokes over a dark textured workshop backdrop, intense rim lighting, flying sparks and golden shards, completely text-free, no letters, no logos, no watermarks.',
    },
    images: [
      {
        id: 'img-a013-1',
        name: 'zion_fake_stars_cover.jpg',
        dataUrl: '/src/assets/images/zion_fake_stars_1797622967702.jpg',
        isPrimary: true,
        addedAt: '2026-12-17T10:20:00.000Z',
      },
    ],
    adaptations: {},
    seoGeo: {
      primaryQueryRu: 'как найти проверенного мастера без фейковых отзывов и посредников',
      primaryQueryEn: 'verified local service reputation without fake 5-star reviews',
      tldr: 'Биржи накруток обесценили рейтинг «5 звёзд», а агрегаторы забирают до 30% комиссии у мастеров. Модуль «Сервисы» в ZION.CITY строит прямую связь по реальным рекомендациям и подтверждённой работе.',
      faq: [
        'В: Почему нельзя доверять звёздам на маркетплейсах услуг?\nО: Рейтинги часто покупаются на биржах накруток, а верх выдачи продаётся через рекламные аукционы.',
        'В: Как формируется репутация мастеров в ZION.CITY?\nО: Только по реальным подтверждённым обращениям и живым рекомендациям внутри города и ближнего круга.',
        'В: Берёт ли платформа скрытую комиссию за контакт?\nО: Нет, люди и специалисты общаются напрямую без посредников.',
      ].join('\n\n'),
      altDescriptions: [
        '16:9: ЗВЁЗДЫ — ФЕЙК! — разбивающиеся фальшивые 5 звёзд и рукопожатие мастера, щит «МАСТЕРА ПО СВОИМ»',
        '1:1: Честная репутация специалиста вместо накрученных отзывов — постер ZION.CITY',
        '4:5: Вертикальный постер о прямой связи с мастерами без комиссий агрегаторов',
      ].join('\n'),
    },
    complianceChecks: {
      noSpam: true,
      honestHeadline: true,
      noPersonalData: true,
      uniqueText: true,
    },
  },
];

function hydrateInitialArticles(platforms: PlatformConfig[]): ArticleItem[] {
  return rawArticles.map((article) => {
    const baseAdaptations = buildAdaptationsForArticle(article, platforms, false);

    if (article.id === 'A-013') {
      const publishedAdaptations: Record<string, PlatformAdaptation> = {};
      for (const [pid, item] of Object.entries(baseAdaptations)) {
        publishedAdaptations[pid] = {
          ...item,
          deliveryStatus: 'Опубликовано',
          publishedAt: '2026-12-17T16:40:00.000Z',
        };
      }
      return { ...article, adaptations: publishedAdaptations };
    }

    if (article.id === 'A-014') {
      // Pre-mark 3 API channels as published today so the dashboard shows active daily progress,
      // while leaving 3 API channels + 7 Manual channels ready for 1-click seeding!
      const prePublished = new Set(['blogger', 'bluesky', 'mastodon']);
      const seededAdaptations: Record<string, PlatformAdaptation> = {};
      for (const [pid, item] of Object.entries(baseAdaptations)) {
        seededAdaptations[pid] = prePublished.has(pid)
          ? {
              ...item,
              deliveryStatus: 'Опубликовано',
              publishedAt: '2026-12-18T10:05:00.000Z',
            }
          : item;
      }
      return { ...article, adaptations: seededAdaptations };
    }

    return { ...article, adaptations: baseAdaptations };
  });
}

export const INITIAL_DAILY_HISTORY: DailySeedingStat[] = [
  { date: '2026-12-12', label: '12.12', apiCount: 5, manualCount: 6 },
  { date: '2026-12-13', label: '13.12', apiCount: 6, manualCount: 5 },
  { date: '2026-12-14', label: '14.12', apiCount: 4, manualCount: 7 },
  { date: '2026-12-15', label: '15.12', apiCount: 6, manualCount: 6 },
  { date: '2026-12-16', label: '16.12', apiCount: 5, manualCount: 6 },
  { date: '2026-12-17', label: '17.12', apiCount: 6, manualCount: 7 },
  { date: '2026-12-18', label: '18.12', apiCount: 3, manualCount: 0 },
];

export function createZeroDailyHistory(): DailySeedingStat[] {
  return INITIAL_DAILY_HISTORY.map((d) => ({ ...d, apiCount: 0, manualCount: 0 }));
}

export function createInitialPipelineState(): PipelineState {
  const platforms = INITIAL_PLATFORMS.map((p) => ({ ...p }));
  const articles = hydrateInitialArticles(platforms);
  return {
    articles,
    platforms,
    agentPrompts: { ...INITIAL_AGENT_PROMPTS },
    dailyHistory: INITIAL_DAILY_HISTORY.map((d) => ({ ...d })),
    selectedArticleId: 'A-014',
    monthlyBaselineArticles: 11,
  };
}
