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
  // 100% API / Webhook automation (8)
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
    format: 'Статья Markdown + теги + обложка',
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
];

export const INITIAL_AGENT_PROMPTS: AgentPrompts = {
  author:
    'Пишет живые, тёплые статьи простым человеческим языком для обычных людей и семей. Без технических терминов, заумных формулировок и штампов ИИ («в современном мире», «важно отметить» и т.д.). Вместо «архитектуры» и «профилей» — понятные образы: спокойное пространство для своих, общение без слежки и навязчивой рекламы, защита внимания и времени. Структура: «Короткий ответ» в начале, живые примеры из быта, «Частые вопросы» (3 Q&A) в конце.',
  editorArtDirector:
    'Ты — главный редактор и арт-директор ZION.CITY. Создавай острые заголовки с высокой открываемостью (до 90 символов), ударные хуки на обложку (2–4 слова ЗАГЛАВНЫМИ с ! или ?!), текст для щита-бейджа (2–4 слова) и 4 готовых англоязычных промпта в фирменном стиле ZION.CITY «Кинематографичный футуристичный постер-инфографика (Split Contrast: проблема vs будущее)»: глубокий сапфирово-синий (#061838–#0B3B8C), электрический циан (#00D4FF–#3CF2FF), тёплое закатное золото (#FFC83D) и тёмный грозовой серо-графитовый с редкими красными неоновыми тревожными акцентами на стороне проблемы. Слева — напряжённая сцена боли из темы статьи; справа/в центре — солнечный футуристичный мегаполис у воды среди зелени, уверенные люди и сияющая голографическая голубая сфера с линиями связей. Фирменные акценты: полупрозрачные тёмно-синие стеклянные карточки (glassmorphism) с белыми линейными иконками в циановых/золотых кольцах (shield, people, globe, padlock, growth chart), volumetric sunbeams, golden rim light, lens flare, photorealistic 3D digital art. 4 формата: 16:9 (1920x1080), 1:1 (1080x1080), 4:5 (1080x1350) и 16:9 YouTube CTR-вариант (эмоциональная реакция, яркий yellow/red brush banner hook, neon cyan screens и glowing directional arrows). В режиме «Без текста» добавляй в конец каждого промпта: no text, no letters, no watermarks, clean visual composition. Запрещены скучный минимализм, бледные пастельные цвета, пустой белый фон и плоские векторные рисунки.',
  adapterRuEn:
    'Переписывает статью под стиль каждой из 8 площадок живым языком без технических терминов. Для Blogger (RU) сохраняет полный формат с «Коротким ответом» и «Частыми вопросами». Для EN-площадок (Discord, Bluesky, Mastodon, Facebook, Dev.to, Telegraph, Tumblr) пишет естественным разговорным английским без дословного перевода и рекламного пафоса. Не вставляет длинные UTM-ссылки внутрь текста — скрипт сам добавляет аккуратную ссылку.',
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
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in dramatic Split Contrast (problem vs future) composition. Wide 16:9 cinematic poster, ratio 1920x1080. Color palette: deep sapphire blue (#061838 to #0B3B8C), radiant electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D), dark stormy slate-graphite with rare neon red warning accents on the problem side. Left dark stormy side: an overwhelmed person surrounded by cracked smartphone screens leaking tangled red surveillance threads and noisy message fragments under warning red light; transitioning across a glowing cyan-gold light seam into the bright sunlit right/center panorama: futuristic waterfront metropolis surrounded by greenery, confident people looking toward the golden horizon, radiant holographic blue globe with glowing cyan encryption lines. Semi-transparent dark-blue glassmorphism cards with circular white linear icons (shield, people, globe, padlock, growth chart) inside neon cyan and gold rings, volumetric sunbeams, golden rim light, lens flare. Bold crisp uppercase headline "ДАННЫЕ УТЕКЛИ?!" in upper center, glowing glassmorphism shield badge bottom right with white padlock icon and label "ЖУРНАЛ ПОД ЗАМОК".',
      prompt_1_1:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in Split Contrast composition. Balanced square 1:1 composition, ratio 1080x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D). Left dark stormy slate-graphite side shows cracked screens leaking red tracking threads; right sunlit side reveals a futuristic waterfront city with greenery, confident people, and a luminous holographic blue globe with encryption arcs. Floating dark-blue glassmorphism UI cards with white linear icons (padlock, shield, globe) in glowing cyan/gold rings, volumetric sunbeams, golden rim light. Clean bold uppercase headline "ДАННЫЕ УТЕКЛИ?!" along the top, glassmorphism badge bottom with white padlock icon and "ЖУРНАЛ ПОД ЗАМОК".',
      prompt_4_5:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY. Vertical 4:5 poster composition, ratio 1080x1350. Dramatic Split Contrast: lower-left dark stormy slate-graphite scene of an overwhelmed user amid cracked screens and neon red warning threads transitioning upward into a towering sunlit futuristic waterfront metropolis among greenery, confident people, and a radiant holographic blue globe with cyan connection lines. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), sunset gold (#FFC83D), floating dark-blue glassmorphism cards with circular white icons in cyan/gold rings, volumetric sunbeams, golden rim light, lens flare. Bold uppercase headline "ДАННЫЕ УТЕКЛИ?!" in the upper third, glowing shield badge at bottom with white padlock icon and "ЖУРНАЛ ПОД ЗАМОК".',
      prompt_youtube_16_9:
        'Ultra-expressive high-contrast YouTube thumbnail poster, ratio 1920x1080, photorealistic 3D digital art. Shocked close-up emotional reaction foreground bridging a stormy dark slate-graphite left side of cracked smartphones and red surveillance sparks against glowing neon cyan holographic data screens and a sunlit futuristic waterfront city (#061838–#0B3B8C, #00D4FF, #FFC83D). Bold glowing yellow (#FFC83D) and crimson red brush banner hook reading "ДАННЫЕ УТЕКЛИ?!", glowing directional cyan arrows pointing to a floating translucent glass padlock and radiant blue globe, glassmorphism badge with white padlock icon and "ЖУРНАЛ ПОД ЗАМОК", intense rim light, lens flare, maximum CTR visual punch.',
      prompt_text_free_16_9:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in dramatic Split Contrast (problem vs future) composition. Wide 16:9 cinematic poster, ratio 1920x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D), dark stormy slate-graphite with rare neon red warning accents on the left. Left dark problem scene: overwhelmed person surrounded by cracked smartphone screens leaking tangled red surveillance threads; right bright sunlit panorama: futuristic waterfront metropolis surrounded by greenery, confident people gazing toward the horizon, radiant holographic blue globe with glowing cyan encryption lines and floating glass padlock. Dark-blue glassmorphism cards with circular white linear icons (shield, people, globe, padlock, growth chart) inside glowing cyan/gold rings, volumetric sunbeams, golden rim light, lens flare, no text, no letters, no watermarks, clean visual composition.',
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
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in dramatic Split Contrast (problem vs future) composition. Wide 16:9 cinematic poster, ratio 1920x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D). Left dark stormy slate-graphite side: stressed parent and child caught in harsh red glare of a hypnotic scrolling screen with chaotic algorithmic feeds; transitioning across a glowing cyan-gold light seam into the sunlit right/center panorama: futuristic waterfront city among lush greenery, joyful protected family inside a luminous cyan energy dome looking toward the golden horizon, radiant holographic blue globe with connection lines. Floating dark-blue glassmorphism cards with circular white linear icons (shield, people, globe, padlock, growth chart) inside neon cyan/gold rings, volumetric sunbeams, golden rim light, lens flare. Bold uppercase headline "ЛОВУШКА ЭКРАНА?!" upper center, glassmorphism shield badge bottom right with white family icon and "БЕЗОПАСНАЯ СЕМЬЯ".',
      prompt_1_1:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in Split Contrast composition. Balanced square 1:1 composition, ratio 1080x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D). Left dark stormy problem zone with hypnotic red scrolling screen noise; right bright sunlit futuristic waterfront city with parks, confident family inside a cyan shield dome, and glowing blue holographic globe. Floating dark-blue glassmorphism cards with circular white icons in glowing rings, volumetric sunbeams, golden rim light. Clean bold uppercase headline "ЛОВУШКА ЭКРАНА?!" at the top, glassmorphism badge at bottom with white family icon and "БЕЗОПАСНАЯ СЕМЬЯ".',
      prompt_4_5:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY. Vertical 4:5 poster composition, ratio 1080x1350. Split Contrast vertical layout: lower-left dark stormy slate-graphite zone of hypnotic scrolling screen glare transitioning upward into a sunlit futuristic waterfront city surrounded by greenery, joyful family inside a glowing electric cyan dome, and radiant holographic blue globe soaring toward golden sunbeams. Palette #061838–#0B3B8C, #00D4FF–#3CF2FF, #FFC83D, floating dark-blue glassmorphism cards with white linear icons in cyan/gold rings, lens flare, golden rim light. Bold uppercase headline "ЛОВУШКА ЭКРАНА?!" in upper third, glowing shield badge bottom with white family icon and "БЕЗОПАСНАЯ СЕМЬЯ".',
      prompt_youtube_16_9:
        'Ultra-expressive high-contrast YouTube thumbnail poster, ratio 1920x1080, photorealistic 3D digital art. Worried-to-determined parent foreground reacting between a dark stormy scrolling screen emitting red glitch sparks and bright neon cyan screens revealing a sunlit futuristic waterfront city and protected family inside a glowing dome (#061838–#0B3B8C, #00D4FF, #FFC83D). Bold glowing yellow (#FFC83D) and crimson red brush banner hook reading "ЛОВУШКА ЭКРАНА?!", glowing directional arrows pointing toward the safe family city sphere, glassmorphism badge with white family icon and "БЕЗОПАСНАЯ СЕМЬЯ", intense rim light, lens flare, high CTR impact.',
      prompt_text_free_16_9:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in dramatic Split Contrast (problem vs future) composition. Wide 16:9 cinematic poster, ratio 1920x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D). Left dark stormy slate-graphite side: stressed parent and child amid harsh red glare of a hypnotic scrolling screen; right bright sunlit panorama: futuristic waterfront metropolis surrounded by greenery, joyful family looking toward the golden horizon inside a luminous cyan energy dome, radiant holographic blue globe with connection lines. Dark-blue glassmorphism cards with circular white linear icons (shield, people, globe, padlock, growth chart) in neon cyan/gold rings, volumetric sunbeams, golden rim light, lens flare, no text, no letters, no watermarks, clean visual composition.',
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
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in dramatic Split Contrast (problem vs future) composition. Wide 16:9 cinematic poster, ratio 1920x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D). Left dark stormy slate-graphite side: frustrated skilled specialist amid shattered fake five-star ratings, red ad-auction sparks, and draining percentage traps; transitioning across a glowing cyan-gold light seam into the bright sunlit right/center panorama: futuristic waterfront city surrounded by greenery, confident craftsmen and citizens shaking hands toward the golden horizon, radiant holographic blue globe with verified trust networks. Floating dark-blue glassmorphism cards with circular white linear icons (shield, people, globe, padlock, growth chart) inside glowing cyan/gold rings, volumetric sunbeams, golden rim light, lens flare. Bold uppercase headline "ЗВЁЗДЫ — ФЕЙК!" upper center, glassmorphism shield badge bottom right with white handshake icon and "МАСТЕРА ПО СВОИМ".',
      prompt_1_1:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in Split Contrast composition. Balanced square 1:1 composition, ratio 1080x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D). Left dark stormy slate-graphite side shows crumbling fake gold five-star ratings under red warning light; right sunlit futuristic waterfront city showcases confident craftsmen shaking hands and a glowing holographic blue globe with verified cyan trust lines. Floating dark-blue glassmorphism cards with circular white icons in neon rings, volumetric sunbeams, golden rim light. Clean bold uppercase headline "ЗВЁЗДЫ — ФЕЙК!" top, glassmorphism badge bottom with white handshake icon and "МАСТЕРА ПО СВОИМ".',
      prompt_4_5:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY. Vertical 4:5 poster composition, ratio 1080x1350. Split Contrast vertical layout: lower-left dark stormy problem zone of shattering fake five-star ratings and red commission warning glare soaring upward into a sunlit futuristic waterfront city among greenery, confident specialists shaking hands, and a radiant holographic blue globe glowing into sunset gold sunbeams. Palette #061838–#0B3B8C, #00D4FF–#3CF2FF, #FFC83D, floating dark-blue glassmorphism cards with circular white icons in cyan/gold rings, golden rim light, lens flare. Bold uppercase headline "ЗВЁЗДЫ — ФЕЙК!" upper third, glowing shield badge bottom with white handshake icon and "МАСТЕРА ПО СВОИМ".',
      prompt_youtube_16_9:
        'Ultra-expressive high-contrast YouTube thumbnail poster, ratio 1920x1080, photorealistic 3D digital art. Shocked-to-confident craftsman foreground bridging a dark stormy slate-graphite left side of shattering fake 5-star review icons and crimson sparks against glowing neon cyan holographic screens and a sunlit futuristic waterfront metropolis (#061838–#0B3B8C, #00D4FF, #FFC83D). Bold glowing yellow (#FFC83D) and crimson red brush banner hook reading "ЗВЁЗДЫ — ФЕЙК!", glowing directional arrows pointing toward a luminous verified trust globe and growth chart, glassmorphism badge with white handshake icon and "МАСТЕРА ПО СВОИМ", intense rim light, lens flare, maximum CTR punch.',
      prompt_text_free_16_9:
        'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in dramatic Split Contrast (problem vs future) composition. Wide 16:9 cinematic poster, ratio 1920x1080. Deep sapphire blue (#061838 to #0B3B8C), electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D). Left dark stormy slate-graphite side: frustrated skilled specialist surrounded by shattered fake five-star ratings and rare red warning accents; right bright sunlit panorama: futuristic waterfront metropolis among greenery, confident craftsmen shaking hands toward the golden horizon, radiant holographic blue globe with verified trust connection lines. Floating dark-blue glassmorphism cards with circular white linear icons (shield, people, globe, padlock, growth chart) inside glowing cyan/gold rings, volumetric sunbeams, golden rim light, lens flare, no text, no letters, no watermarks, clean visual composition.',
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
      // while leaving 5 API channels ready for 1-click seeding!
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
  { date: '2026-12-12', label: '12.12', apiCount: 7, manualCount: 0 },
  { date: '2026-12-13', label: '13.12', apiCount: 8, manualCount: 0 },
  { date: '2026-12-14', label: '14.12', apiCount: 6, manualCount: 0 },
  { date: '2026-12-15', label: '15.12', apiCount: 8, manualCount: 0 },
  { date: '2026-12-16', label: '16.12', apiCount: 7, manualCount: 0 },
  { date: '2026-12-17', label: '17.12', apiCount: 8, manualCount: 0 },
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
