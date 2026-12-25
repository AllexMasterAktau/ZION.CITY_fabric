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
    'Ты — главный редактор и арт-директор ZION.CITY. Создавай острые заголовки с высокой открываемостью (до 90 символов), короткие триггерные хуки на обложку (2–4 слова ЗАГЛАВНЫМИ с ! или ?!) и 8 полностью разных англоязычных промптов для площадок (1 RU Google Blogger + 7 EN: Dev.to, Telegraph, Discord, Bluesky, Facebook, Mastodon, Tumblr). Каждый промпт должен опираться исключительно на живой сюжет конкретной статьи — разные места действия, объекты, эмоции, ракурсы, палитра и свет. Для карточки Blogger (RU) обязательно указывай EXACT Russian Cyrillic text on banner: "...". Для всех 7 EN-карточек пиши строго на английском без единой кириллической буквы с EXACT English text on banner: "...". No Cyrillic letters. Запрещены любые повторяющиеся шаблоны, пустой минимализм, бледные пастельные цвета и водяные знаки.',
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
        'Wide-angle 24mm photorealistic editorial poster, aspect ratio 16:9 (1280x720 pixels). Nighttime apartment kitchen lit by harsh neon magenta doorway light where personal paper notebooks, envelopes, and sticky notes burst outward from a half-open filing cabinet into rushing wind down a dark hallway, while a determined woman calmly seals a leather journal inside a warm amber desk lamp circle. Crimson sparks, deep indigo shadows, razor-sharp focus, bold tilted yellow-and-red brush banner. EXACT Russian Cyrillic text on banner: "ДАННЫЕ УТЕКЛИ?!".',
      prompt_1_1:
        'Tight 85mm macro editorial photograph, aspect ratio 1:1 (1080x1080 pixels). A translucent glass jar filled with glowing handwritten index cards sits untouched on a sunlit slate window ledge while crumpled red advertising receipts scatter blurrily outside in driving rain. High-contrast amber-gold and slate-blue palette, crisp water droplets, bold painted tape banner. EXACT English text on banner: "PRIVATE NOTES LEAKED?". No Cyrillic letters.',
      prompt_4_5:
        'Tall vertical 4:5 editorial poster (1080x1350 pixels). Low-angle shot inside a towering archive atrium where endless glowing paper slips drift like confetti from overhead air vents toward tiny silhouettes below, while one calm beam of warm golden sunlight isolates a closed linen diary on a walnut reading table. Rich espresso shadows, electric cyan rim light, vivid scarlet accent headline tape. EXACT English text on banner: "WHO READS YOUR LIFE?". No Cyrillic letters.',
      prompt_youtube_16_9:
        'Expressive 35mm candid close-up editorial frame, 16:9 (1280x720 pixels). Startled commuter on a rain-streaked evening subway platform realizing printed shadows of their daily schedule and coffee receipts are mirrored across glowing billboard glass behind them. Burnt orange spotlight, cobalt midnight shadows, high-CTR contrast. Bold painted banner reading EXACT English text on banner: "STOP THE TRACKING!". No Cyrillic letters.',
      prompt_text_free_16_9:
        'Overhead flat-lay studio photograph, 16:9 (1280x720 pixels). A neat private walnut desk holding a closed dark-green cloth journal, fountain pen, and warm espresso cup, sharply framed against a chaotic border of red sale flyers, tangled tracking barcodes, and stray confetti slipping off the edges of the frame. Crisp diagonal sunlight, rich contrast, no text, no letters, no watermarks.',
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
        'Wide cinematic 16:9 editorial photograph (1280x720 pixels). A family living room at dusk where a bright hallway lantern casts warm gold across wooden floorboards and board games, while one corner of the sofa glows cold magenta from an endless looping video stream pulling a child away from dinner. Vivid contrast between warm tungsten family life and harsh electric glare. Bold yellow-and-scarlet brush plaque. EXACT Russian Cyrillic text on banner: "ЛОВУШКА ЭКРАНА?!".',
      prompt_1_1:
        'Dramatic square 1:1 editorial poster (1080x1080 pixels). Overhead view of a wooden dining table half-covered in steaming soup bowls, crayons, and a printed weekend map, while the opposite half disappears into spinning colorful filmstrips rushing down an endless spiral tunnel. Saturated emerald-gold warmth against deep plum darkness. Crisp banner reading EXACT English text on banner: "BREAK THE SCROLL!". No Cyrillic letters.',
      prompt_4_5:
        'Vertical 4:5 editorial magazine cover (1080x1350 pixels). A father switching off a loud glowing neon bedroom sign while opening tall patio curtains to golden morning breeze, letting paper airplanes and bicycles wait invitingly on a sunny balcony garden outside. High-contrast coral-red, deep navy, and sunrise amber tones. EXACT English text on banner: "QUIET HOME INTERNET". No Cyrillic letters.',
      prompt_youtube_16_9:
        'High-energy tilted 35mm editorial shot, 16:9 (1280x720 pixels). A bright brass alarm clock sits buried beneath overflowing glossy red carnival tickets and flashing popcorn ribbons, symbolizing endless autoplay distractions stealing family evenings. Sharp studio rim light, vivid yellow spotlight against dark charcoal backdrop. EXACT English text on banner: "WHO STEALS EVENING?". No Cyrillic letters.',
      prompt_text_free_16_9:
        'Warm documentary-style 16:9 scene (1280x720 pixels). Smiling parents and child baking bread together at a sunlit wooden counter beside open backyard windows, while behind a frosted glass door in the far hallway faint flickering neon television reflections stay completely shut out. Strong golden rim light, crisp editorial grain, no text, no letters, no watermarks.',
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
        'High-contrast 16:9 theatrical stage poster (1280x720 pixels). Rows of hollow painted cardboard trophy ribbons collapse like dominoes under a harsh crimson spotlight, while a smiling neighborhood baker hands a fresh warm loaf directly across a sunlit market counter beside bright awnings. Electric yellow-gold accents, deep obsidian shadows. Bold tilted banner: EXACT Russian Cyrillic text on banner: "ЗВЁЗДЫ — ФЕЙК!".',
      prompt_1_1:
        'Square 1:1 macro editorial shot (1080x1080 pixels). A glossy plastic gold foil medal peeling open in bright studio side-light to reveal cheap gray foam inside, placed beside a real handwritten recommendation postcard pinned on warm corkboard. Dramatic scarlet-gold rim light, razor-sharp detail. EXACT English text on banner: "BOUGHT REVIEWS EXPOSED". No Cyrillic letters.',
      prompt_4_5:
        'Vertical 4:5 editorial poster (1080x1350 pixels). A towering stack of flashy auction paddles and neon price tags fades into cool slate rain shadows, lifting upward toward a warm sunlit neighborhood bulletin board covered in honest neighbor referral notes and fresh coffee cups. Crisp geometric composition. EXACT English text on banner: "TRUST REAL NEIGHBORS". No Cyrillic letters.',
      prompt_youtube_16_9:
        'Candid 35mm street scene, 16:9 (1280x720 pixels). A surprised homeowner peels a gleaming fake gold sticker off a shopfront window to discover a real handwritten chalk phone number from a trusted local specialist glowing warmly in morning sunbeams. Saturated teal shadows, vivid amber flare. EXACT English text on banner: "STOP PAYING AD BIDS!". No Cyrillic letters.',
      prompt_text_free_16_9:
        'Sunlit courtyard table 16:9 editorial photograph (1280x720 pixels). Two smiling neighbors sharing espresso and pinning a simple handwritten recommendation card onto a wooden community noticeboard while bright autumn leaves blur across warm golden sunbeams behind them, far from crumbling plastic gold confetti on the shaded curb. No text, no letters, no watermarks.',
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
