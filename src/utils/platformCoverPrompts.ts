import type { ArticleItem, PlatformLang } from '../types/pipeline';

export type CoverPromptMode = 'with_text' | 'text_free';

export interface PlatformCoverSpec {
  id:
    | 'blogger'
    | 'devto'
    | 'telegraph'
    | 'discord'
    | 'bluesky'
    | 'facebook'
    | 'mastodon'
    | 'tumblr';
  name: string;
  lang: PlatformLang;
  aspectRatio: '16:9' | '1:1' | '4:5';
  dimensions: string;
  sizeLabel: string;
  compositionNote: string;
}

export const PLATFORM_COVER_SPECS: PlatformCoverSpec[] = [
  {
    id: 'blogger',
    name: 'Google Blogger',
    lang: 'RU',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    compositionNote: 'Кинематографичный главный постер с русским триггером',
  },
  {
    id: 'devto',
    name: 'Dev.to',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    compositionNote: 'Журнальный постер с крупным предметом-метафорой в центре',
  },
  {
    id: 'telegraph',
    name: 'Telegraph',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    compositionNote: 'Сторителлинг-кадр с живой сценой и вопросом-хуком',
  },
  {
    id: 'discord',
    name: 'Discord',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    compositionNote: 'Динамичный YouTube-кадр с крупным планом эмоции',
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    lang: 'EN',
    aspectRatio: '16:9',
    dimensions: '1280×720',
    sizeLabel: '16:9 · 1280×720',
    compositionNote: 'Смелая постер-графика с 1–2 мощными акцентами',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    lang: 'EN',
    aspectRatio: '1:1',
    dimensions: '1080×1080',
    sizeLabel: '1:1 · 1080×1080',
    compositionNote: 'Квадратный высокий-CTR постер: контраст проблемы и решения',
  },
  {
    id: 'mastodon',
    name: 'Mastodon',
    lang: 'EN',
    aspectRatio: '1:1',
    dimensions: '1080×1080',
    sizeLabel: '1:1 · 1080×1080',
    compositionNote: 'Чистый квадратный арт-постер (3D-диорама / вид сверху)',
  },
  {
    id: 'tumblr',
    name: 'Tumblr',
    lang: 'EN',
    aspectRatio: '4:5',
    dimensions: '1080×1350',
    sizeLabel: '4:5 · 1080×1350',
    compositionNote: 'Вертикальный журнальный постер (Reels/Shorts формат)',
  },
];

interface ThemeVisualPack {
  key: string;
  pattern: RegExp;
  bloggerScene: string;
  devtoObject: string;
  telegraphScene: string;
  discordEmotion: string;
  blueskyGraphic: string;
  facebookContrast: string;
  mastodonDiorama: string;
  tumblrVertical: string;
  palette: string;
  enContext: {
    category: string;
    headline: string;
    angle: string;
  };
  enTriggers: {
    devto: string;
    telegraph: string;
    discord: string;
    bluesky: string;
    facebook: string;
    mastodon: string;
    tumblrTop: string;
    tumblrBottom: string;
  };
}

const THEME_PACKS: ThemeVisualPack[] = [
  {
    key: 'reviews_money',
    pattern: /зв[ёе]зд|отзыв|мастер|посредн|комисс|деньг|доход|выруч|репутац|бирж|накрут|переплат|агрегат/i,
    bloggerScene:
      'a skilled carpenter standing firmly in a sunlit workshop while oversized glossy hollow plastic five-star tokens tumble off a table and burst into crimson sparks beside flying paper receipts',
    devtoObject:
      'a single hyper-detailed gilded rating star split cleanly down the middle revealing hollow cheap cardboard and a red price tag inside, floating over a dramatic matte obsidian studio pedestal',
    telegraphScene:
      'a homeowner and an independent electrician talking honestly over a kitchen table lined with blueprints, warm tungsten window light contrasting with a stormy stack of printed fake review cards tossed into a bin',
    discordEmotion:
      'extreme close-up of a stunned craftsman holding a torn invoice showing a shrinking payout beside exploding bright yellow percentage tags and fiery red rim light across a dark industrial backdrop',
    blueskyGraphic:
      'a bold stark silhouette of two hands shaking firmly through a bright amber paper tear slicing across a sea of flat crimson star stamps',
    facebookContrast:
      'a dynamic side-by-side real-life framing: exhausted freelancer watching banknotes slip into a towering cash-slot funnel on one edge versus a smiling craftsman paid directly with crisp bills in warm sunlight on the opposite edge',
    mastodonDiorama:
      'isometric overhead 3D miniature diorama of a neighborhood street where tiny glowing storefronts pass direct golden handshake tokens across rooftops while a bulky middleman tollbooth sits deserted off to the side',
    tumblrVertical:
      'tall editorial magazine composition showing a giant gleaming brass wrench cutting straight through a tangled red ribbon of commission coupons as golden dust drifts up toward bright studio light',
    palette: 'saturated crimson (#E5192D), electric amber yellow (#FFD400), warm copper light, and deep matte charcoal shadows',
    enContext: {
      category: 'Local Craftsmen & Direct Work',
      headline: 'Why middlemen and fake ratings quietly drain real professionals',
      angle: 'Real reputation and direct client pay beat paid stars and hidden commissions',
    },
    enTriggers: {
      devto: 'FAKE 5 STARS',
      telegraph: 'WHO REALLY GETS PAID?',
      discord: '30% GONE?!',
      bluesky: 'HIRE BY TRUST',
      facebook: 'STOP PAYING FEES',
      mastodon: 'DIRECT WORK',
      tumblrTop: 'STARS LIE.',
      tumblrBottom: 'REAL WORK WINS',
    },
  },
  {
    key: 'family_screens',
    pattern: /реб[ёе]нок|дети|детск|сем[ья]|экран|завис|скролл|дофамин|вечер|родител|подрост|игруш|мульт/i,
    bloggerScene:
      'a warm living room at dusk where a parent gently closes a blinding neon-red hypnotizing television cabinet pulling swirling paper cartoons away from a fascinated child, revealing a bright backyard window glowing with golden sunset light',
    devtoObject:
      'a glossy vintage hourglass tilted horizontally with glowing neon confetti and video-play buttons pouring out on one side while calm wooden toy blocks and warm sunlight rest on the other side',
    telegraphScene:
      'candid cinematic photograph of a mother sitting beside her son at a wooden table with board games and steaming cocoa while a forgotten dark tablet sits face-down across the room under dramatic amber lamp light',
    discordEmotion:
      'intense close-up portrait of a wide-eyed parent pulling a plug out of a roaring neon-magenta slot-machine feed box erupting with flying bright red hearts, bells, and lightning sparks',
    blueskyGraphic:
      'a striking graphic composition of a crisp black paper cutout of a family walking out of a bright glowing red funnel into a blazing golden open door',
    facebookContrast:
      'vivid editorial contrast scene: tired child mesmerized under harsh red autoplay glare in one frame versus laughing family building a wooden rocket together in crisp golden afternoon sun',
    mastodonDiorama:
      'overhead 3D architectural diorama of a cozy home interior with glowing warm lamps, a garden patio, and a family dinner table, completely clearing away a swarm of tiny floating red notification bubbles at the doorstep',
    tumblrVertical:
      'vertical poster-style shot of a glowing paper airplane launched by a child soaring straight up out of a dark swirling sea of blinking red video thumbnails into a vivid sunny sky',
    palette: 'vivid flame red (#F21D2F), punchy sun yellow (#FFE01B), warm living-room amber, and deep dramatic indigo shadows',
    enContext: {
      category: 'Family & Digital Wellbeing',
      headline: 'How endless autoplay feeds steal quiet family evenings',
      angle: 'Reclaim children focus and warm offline evenings without screen traps',
    },
    enTriggers: {
      devto: 'THE SCROLL TRAP',
      telegraph: 'WHO OWNS THEIR EVENING?',
      discord: 'STOLEN FOCUS!',
      bluesky: 'CALM HOME',
      facebook: 'RECLAIM FAMILY TIME',
      mastodon: 'NO FEED NOISE',
      tumblrTop: 'ENDLESS SCROLL?',
      tumblrBottom: 'TAKE BACK NIGHT',
    },
  },
  {
    key: 'privacy_leaks',
    pattern: /данн|утек|переписк|чат|слежк|трекер|метадан|дневник|архив|приват|продаж|профил|шпион|личн/i,
    bloggerScene:
      'a tense night-time desk scene where a startled woman discovers hundreds of bright yellow sticky notes detailing her private errands escaping through an air vent toward a looming spotlighted billboard alley outside',
    devtoObject:
      'an open leather personal journal with pages lifting dramatically off the binding while tiny red paper price tags cling to the floating sheets against a crisp deep charcoal studio backdrop',
    telegraphScene:
      'expressive editorial photo of a man drawing heavy velvet curtains across a sunlit cafe window as shadowy paper silhouettes try to peek at a handwritten letter resting beside his coffee cup',
    discordEmotion:
      'high-impact YouTube thumbnail close-up of a shocked young man holding his breath as dozens of bright crimson camera lenses and floating yellow barcode tags erupt from an opened envelope behind him',
    blueskyGraphic:
      'minimal bold poster artwork showing a crisp wax-sealed crimson envelope resting untouched in the center of a sharp black-and-yellow spotlight beam cutting through dark haze',
    facebookContrast:
      'strong real-life visual contrast: anxious shopper surrounded by towering neon sales-eye billboards shouting prices on one side versus a relaxed person reading a paper notebook on a quiet sunlit balcony on the other',
    mastodonDiorama:
      'clean top-down 3D miniature diorama of a cozy apartment studio surrounded by a high warm cedar garden fence where private handwritten letters stay neatly stacked on a sunlit desk',
    tumblrVertical:
      'striking vertical magazine poster of a giant translucent glass jar holding personal family snapshots and handwritten letters lifted gently upward away from grasping dark crimson coupon tags below',
    palette: 'punchy warning crimson (#E6162A), high-voltage yellow (#FFE100), warm brass tungsten highlights, and ink-black contrast',
    enContext: {
      category: 'Privacy & Personal Data',
      headline: 'Where private messages and daily journals quietly end up',
      angle: 'Keep personal diaries and conversations private, never sold to advertisers',
    },
    enTriggers: {
      devto: 'YOUR DATA SOLD',
      telegraph: 'WHO READS YOUR DIARY?',
      discord: 'EXPOSED?!',
      bluesky: 'PRIVATE BY DESIGN',
      facebook: 'NOT FOR SALE',
      mastodon: 'YOUR ARCHIVE',
      tumblrTop: 'FREE APP.',
      tumblrBottom: 'YOU ARE THE PRICE',
    },
  },
  {
    key: 'ads_attention',
    pattern: /реклам|баннер|маркет|таргет|навязч|шум|вниман|фокус|устал|выгор|уведомл|всплыв|кликбейт|тревог/i,
    bloggerScene:
      'a person walking calmly through a chaotic downtown alley plastered with screaming glowing yellow and red discount banners bursting off the walls, stepping into a sunlit brick courtyard filled with clear quiet air',
    devtoObject:
      'a heavy matte-black megaphone exploding into dozens of tangled red siren ribbons and crumpled flyer paper, captured in crisp ultra-sharp high-speed macro studio lighting',
    telegraphScene:
      'cinematic storytelling shot of a tired designer removing flashing red pop-up signs stuck to her desk lamp and placing a single clean ceramic mug beside an open sketchbook in dramatic afternoon sunbeams',
    discordEmotion:
      'dramatic close-up reaction of a stressed office worker covering his ears as giant blazing yellow exclamation marks and red ringing alarm bells blast diagonally across a smoky high-contrast background',
    blueskyGraphic:
      'ultra-bold minimalist graphic poster showing a single jagged lightning bolt cutting cleanly through a wall of noisy red-and-black megaphone icons into vivid bright gold silence',
    facebookContrast:
      'eye-catching square contrast poster: overwhelmed commuter buried in flying neon discount flyers on one half versus a focused happy person sipping coffee on a quiet sunlit rooftop terrace on the other',
    mastodonDiorama:
      'isometric top-down 3D miniature diorama of a calm sunlit reading room encircled by green courtyards, walled neatly away from a distant swirling red cloud of tiny advertising blimps and flashing signs',
    tumblrVertical:
      'tall editorial poster showing a giant crisp pair of studio scissors snipping a loud bundle of screaming red billboard streamers so peaceful golden confetti floats upward through bright light',
    palette: 'explosive scarlet (#EC1C24), radiant canary yellow (#FFD600), crisp bone white highlights, and rich obsidian black',
    enContext: {
      category: 'Ad-Free Focus & Calm Tech',
      headline: 'Why aggressive ads exhaust your attention every single day',
      angle: 'Trade noisy discount banners and pop-ups for a calm, focused digital space',
    },
    enTriggers: {
      devto: 'NOISE TAX',
      telegraph: 'TIRED OF BEING SOLD?',
      discord: 'STOP THE NOISE!',
      bluesky: 'ZERO AD NOISE',
      facebook: 'BUY BACK FOCUS',
      mastodon: 'QUIET SPACE',
      tumblrTop: 'LOUDER ADS.',
      tumblrBottom: 'QUIETER MIND',
    },
  },
  {
    key: 'email_spam_scam',
    pattern: /почт|спам|письм|мошен|фишинг|рассылк|подписк|ящик|звонок|афер|взлом/i,
    bloggerScene:
      'a vintage hallway where an overflowing brass mailbox shoots a dramatic waterfall of crumpled red junk flyers and warning stamps across the floor while a homeowner catches one crisp cream-colored personal letter in warm beam light',
    devtoObject:
      'a gleaming chrome fishing hook dangling a bright golden fake prize ticket inside an open dark-metal mail slot, photographed with crisp editorial rim lighting and sharp sparks',
    telegraphScene:
      'cinematic storytelling photo of an older man calmly sorting a neat small stack of real handwritten letters by a sunny window while a huge red trash bin overflows with shredded spam envelopes behind him',
    discordEmotion:
      'punchy YouTube-style close-up of a startled woman slamming a bright metal lid onto an erupting mail bin blasting out glowing red warning envelopes and blazing yellow scam tags',
    blueskyGraphic:
      'bold minimalist poster graphic of one pristine ivory envelope soaring effortlessly upward above a sharp jagged red silhouette of fishhooks and warning triangles',
    facebookContrast:
      'high-CTR square contrast: chaotic desk buried under a towering mountain of unread red spam notices versus a peaceful clean wooden table holding three important personal letters in warm sunlight',
    mastodonDiorama:
      'overhead 3D miniature diorama of a crisp neighborhood post office sorting table where real warm-gold letters glide straight to neat wooden homes while flashy red junk mail drops into a closed recycle chute',
    tumblrVertical:
      'vertical magazine poster of a towering spiral tornado of torn red coupon flyers funneling downward while a single clean golden-edged personal letter floats smoothly at the bright center',
    palette: 'urgent crimson (#E11D2E), vivid lemon gold (#FFE100), warm brass highlights, and deep slate shadows',
    enContext: {
      category: 'Email & Scam Protection',
      headline: 'How junk mail and phishing traps hijack everyday inboxes',
      angle: 'Keep real personal letters front and center while shutting out spam and scams',
    },
    enTriggers: {
      devto: 'INBOX AMBUSH',
      telegraph: 'WHO GOT YOUR EMAIL?',
      discord: 'SCAM ALERT!',
      bluesky: 'CLEAN INBOX',
      facebook: 'STOP JUNK MAIL',
      mastodon: 'REAL LETTERS',
      tumblrTop: '999 UNREAD.',
      tumblrBottom: 'ZERO JUNK',
    },
  },
  {
    key: 'news_manipulation',
    pattern: /новост|фейк|манипул|думскролл|паник|медиа|лент|пропаганд|истери|заголовк/i,
    bloggerScene:
      'a dramatic rainy evening street where giant stacked newspapers flare with glaring crimson breaking-news headlights around a hurried reader, leading toward a calm sunlit cafe archway ahead',
    devtoObject:
      'a thick folded broadsheet newspaper whose glowing fiery red ink erupts upward like smoke into sharp flying confetti fragments against a high-contrast pitch-black studio background',
    telegraphScene:
      'expressive storytelling photograph of a thoughtful woman folding away a screaming red tabloid on a wooden park bench and looking up calmly into warm golden morning light piercing through trees',
    discordEmotion:
      'explosive close-up reaction of a stunned reader dropping a coffee cup as blazing red sirens, bright yellow breaking-news strips, and swirling torn headlines shoot outward behind him',
    blueskyGraphic:
      'stark bold poster art showing a single calm bright golden horizon line slicing horizontally straight through a jagged storm of screaming red newsprint stripes',
    facebookContrast:
      'punchy square contrast: anxious person squinting at flashing red headline tickers at midnight versus a clear-headed reader enjoying calm morning coffee with a concise tidy digest in sunlight',
    mastodonDiorama:
      'clean top-down 3D miniature diorama of a bright town square newsstand displaying neat calm folded papers inside a sunny park while a loud red megaphone van drives away past the outer edge',
    tumblrVertical:
      'vertical editorial poster showing a giant magnifying glass revealing tiny frantic red puppets pulling strings beneath a towering stack of dramatic headline newspapers bathed in sharp spotlight beams',
    palette: 'alarm scarlet (#E6192C), blazing headline yellow (#FFD800), ink-black contrast, and warm dawn gold',
    enContext: {
      category: 'Calm News & Media Literacy',
      headline: 'Why panic-driven headlines hijack your mood every morning',
      angle: 'Replace outrage feeds and fear-mongering alerts with clear, honest summaries',
    },
    enTriggers: {
      devto: 'OUTRAGE BAIT',
      telegraph: 'WHO PROFITS FROM PANIC?',
      discord: 'NEWS TRAP!',
      bluesky: 'FACTS NOT FEAR',
      facebook: 'END DOOMSCROLL',
      mastodon: 'CALM NEWS',
      tumblrTop: 'BUILT TO SCARE.',
      tumblrBottom: 'BUILT FOR CLARITY',
    },
  },
  {
    key: 'calendar_chaos',
    pattern: /календар|распис|опозд|кружк|план|хаос|заметк|дел|забы|утро|график|тайм/i,
    bloggerScene:
      'a busy family kitchen at morning rush where dozens of fluttering red and yellow paper reminders fly off the fridge in a whirlwind before snapping cleanly onto one crisp sunlit wooden wall planner',
    devtoObject:
      'a towering crooked Jenga stack of bright yellow alarm clocks and torn calendar pages wobbling sharply under a warm spotlight against a deep matte charcoal backdrop',
    telegraphScene:
      'warm candid photo of two parents smiling calmly in a bright hallway checking one clean hallway wall schedule while kids lace sneakers peacefully in golden morning sunbeams',
    discordEmotion:
      'high-energy close-up of a frazzled parent staring in shock as red alarm clocks, sticky notes, and flying lunchbox notes explode outward diagonally with electric yellow flash streaks',
    blueskyGraphic:
      'bold minimal graphic composition of one crisp sunny golden timeline bar piercing through a tangled knot of flashing red calendar squares',
    facebookContrast:
      'vivid square contrast: frantic morning chaos surrounded by ringing clocks and overflowing reminder notes versus a smooth smiling family breakfast with everything clearly organized on a calm board',
    mastodonDiorama:
      'overhead 3D miniature diorama of a tidy sunlit desk with wooden blocks representing school, errands, dinner, and rest arranged harmoniously in crisp warm morning shadows',
    tumblrVertical:
      'tall editorial poster showing a giant dramatic domino chain of ringing red clocks suddenly halted by a sturdy bright yellow wooden wedge standing tall under crisp golden studio beams',
    palette: 'vivid tomato red (#EB212E), bright signal yellow (#FFE100), warm morning amber, and deep espresso shadows',
    enContext: {
      category: 'Family Schedule & Daily Rhythm',
      headline: 'How scattered reminders turn mornings into daily chaos',
      angle: 'Bring school, errands, and rest together in one calm shared daily plan',
    },
    enTriggers: {
      devto: 'SCHEDULE CHAOS',
      telegraph: 'MISSED IT AGAIN?',
      discord: 'TOO MUCH NOISE!',
      bluesky: 'ONE CLEAR PLAN',
      facebook: 'TAME THE WEEK',
      mastodon: 'CALM RHYTHM',
      tumblrTop: 'LATE AGAIN.',
      tumblrBottom: 'ONE SHARED DAY',
    },
  },
  {
    key: 'community_neighbors',
    pattern: /сосед|город|круг|своих|встреч|довери|сообщ|район|друз|жив[оы]|общен|люд/i,
    bloggerScene:
      'a lively golden-hour courtyard between warm brick buildings where neighbors share fresh bread, hand over a toolbox, and laugh under glowing string lights while distant noisy billboards fade into dark mist behind',
    devtoObject:
      'a vibrant glossy terracotta front door key resting on a clean matte pedestal casting a crisp golden shadow shaped like an open welcoming porch across rich dark slate',
    telegraphScene:
      'cinematic documentary-style photograph of two smiling neighbors helping carry a wooden shelf up sunlit garden steps while warm evening light paints the brick alley in vivid amber and crimson tones',
    discordEmotion:
      'energetic close-up portrait of a beaming local maker waving warmly toward the camera with dynamic golden light rays and punchy yellow sparks slicing through a dramatic deep charcoal city night backdrop',
    blueskyGraphic:
      'bold graphic poster showing five crisp bright amber stepping stones linking real sunlit rooftops cleanly across a stark deep-black gap',
    facebookContrast:
      'striking square contrast: lonely commuter scrolling anonymous harsh comments in a dim cold room versus joyful neighbors greeting each other face-to-face at a sunlit weekend market table',
    mastodonDiorama:
      'charming top-down 3D miniature diorama of a sunlit green courtyard block with tiny bakeries, bike paths, wooden benches, and warm glowing windows linked by cozy stone walkways',
    tumblrVertical:
      'vertical poster-style frame of warm glowing café string lights crisscrossing a dramatic deep-blue dusk courtyard where real people gather laughing at wooden street tables below',
    palette: 'warm fiesta crimson (#E02332), sunset gold (#FFD100), rich copper light, and deep twilight slate',
    enContext: {
      category: 'Neighborhood & Real Community',
      headline: 'Why local trust matters more than loud anonymous crowds',
      angle: 'Connect directly with real neighbors and trusted local people without noise',
    },
    enTriggers: {
      devto: 'REAL NEIGHBORS',
      telegraph: 'WHERE DID TRUST GO?',
      discord: 'NO MORE STRANGERS!',
      bluesky: 'LOCAL FIRST',
      facebook: 'FIND YOUR CIRCLE',
      mastodon: 'WARM TOWN',
      tumblrTop: 'LOUD CROWDS.',
      tumblrBottom: 'REAL CIRCLE',
    },
  },
  {
    key: 'ai_bots_authenticity',
    pattern: /ии|нейросет|бот|дипфейк|штамп|помощник|искусств|подделк|голос|живой текст|робот/i,
    bloggerScene:
      'a dramatic sunlit writer studio where a real human hand writes boldly with a golden fountain pen on crisp paper while dozens of identical stiff pale cardboard cutout robots dissolve into glowing red sparks behind the desk',
    devtoObject:
      'a vivid glossy porcelain mask cracking neatly open to reveal bright warm handwritten journal pages glowing from within on a dark high-contrast obsidian tabletop',
    telegraphScene:
      'expressive storytelling photograph of an editor tossing stacked identical grey printed drafts aside and smiling warmly as she reads a lively marked-up handwritten note under golden desk-lamp beams',
    discordEmotion:
      'high-contrast YouTube close-up of a shocked writer pointing at a row of grinning identical neon-red cardboard mannequins while bright yellow lightning accents erupt behind his shoulder',
    blueskyGraphic:
      'minimal bold poster graphic depicting one blazing golden ink stroke slashing vibrantly across a monotonous black-and-red grid of identical rubber stamps',
    facebookContrast:
      'vivid square contrast: soulless conveyor belt spitting identical flat grey flyers in harsh red light versus a charismatic human creator speaking warmly across a sunlit wooden studio desk',
    mastodonDiorama:
      'clean overhead 3D miniature diorama of a cozy editorial workshop table filled with real coffee cups, colorful pencils, paper proofs, and warm daylight contrasting with one tiny dusty cardboard bot boxed up in the corner',
    tumblrVertical:
      'tall editorial magazine poster of a giant sculptural brass fountain pen rising dramatically out of a sea of crumpled identical grey scripts with glowing amber ink droplets soaring upward',
    palette: 'electric crimson (#E81C2C), vivid marigold yellow (#FFD500), crisp ivory highlights, and deep charcoal ink',
    enContext: {
      category: 'Human Voice & Authenticity',
      headline: 'Why readers instantly tune out robotic copy-paste content',
      angle: 'Genuine human stories and honest voices always beat automated noise',
    },
    enTriggers: {
      devto: 'SPOT THE BOT',
      telegraph: 'WHO REALLY WROTE THIS?',
      discord: 'ALL SOUNDS FAKE!',
      bluesky: 'HUMAN VOICE',
      facebook: 'REAL OVER SLOP',
      mastodon: 'REAL AUTHORS',
      tumblrTop: 'COPY-PASTE AGE.',
      tumblrBottom: 'WRITE FOR REAL',
    },
  },
];

const FALLBACK_VISUAL_ANGLES = [
  {
    bloggerScene:
      'a dramatic editorial hero scene of a determined person stepping out of a chaotic stormy alley packed with loud crimson clutter into a sharp golden spotlight illuminating a calm sunlit open workspace',
    devtoObject:
      'a bold oversized everyday glass-and-brass compass needle swinging decisively away from tangled red string toward a warm golden spark on a matte dark pedestal',
    telegraphScene:
      'candid cinematic photograph of a focused person sorting a chaotic pile of loud torn paper notes beside a sunny window, revealing one clear calm workspace glowing with amber rim light',
    discordEmotion:
      'intense YouTube thumbnail close-up of an expressive wide-eyed person reacting sharply to bursting bright yellow spark ribbons and crimson warning flashes across a dark high-contrast studio backdrop',
    blueskyGraphic:
      'ultra-bold minimalist poster art of one sharp luminous golden arrow slicing straight through a dense wall of noisy red-and-black diagonal stripes',
    facebookContrast:
      'high-CTR square visual contrast: cluttered overwhelming desk bathed in tense crimson shadow on one side versus a bright clear sunny wooden table filled with calm focus on the other',
    mastodonDiorama:
      'overhead isometric 3D miniature diorama of a tidy sunlit wooden desk island floating peacefully beside a swirling tiny red cloud of flying junk flyers and warning tags',
    tumblrVertical:
      'tall vertical magazine poster of a bright golden lantern swinging high above a tangled dark crimson maze of noisy paper strips radiating dynamic volumetric light rays',
    palette: 'high-contrast scarlet (#E6192C), blazing yellow (#FFD800), warm golden tungsten light, and deep matte charcoal',
    enContext: {
      category: 'Everyday Digital Life',
      headline: 'The hidden everyday cost of noisy online platforms',
      angle: 'Choose clarity, privacy, and honest human connection over platform noise',
    },
    enTriggers: {
      devto: 'THE REAL COST',
      telegraph: 'WHAT NOBODY TELLS YOU',
      discord: 'WAKE UP CALL!',
      bluesky: 'CLEAR CHOICE',
      facebook: 'TIME TO CHANGE',
      mastodon: 'LESS NOISE',
      tumblrTop: 'HIDDEN CATCH.',
      tumblrBottom: 'SEE CLEARLY',
    },
  },
  {
    bloggerScene:
      'an energetic sunlit doorway scene where a confident homeowner tosses tangled loud neon discount banners out onto a shadowed street while rich golden afternoon sun floods the bright clean room inside',
    devtoObject:
      'a hyper-detailed shattered red carnival megaphone lying beside a crisp single golden bell shining brilliantly under razor-sharp studio spotlighting',
    telegraphScene:
      'warm editorial photo of two friends having an authentic animated conversation across a sun-drenched wooden cafe table while loud distracting posters blur far into the dark rainy background',
    discordEmotion:
      'explosive close-up reaction of a surprised everyday person holding up both hands as blazing yellow exclamation arcs and vivid crimson energy streaks tear across an ink-black background',
    blueskyGraphic:
      'stark editorial poster graphic of a crisp bright golden paper plane launching fiercely out of a tangled pitch-black and crimson knot',
    facebookContrast:
      'punchy square contrast frame: exhausted person drowning in noisy red flashing alerts in dim darkness versus a smiling energized person stepping briskly through a sunlit park archway',
    mastodonDiorama:
      'clean top-down 3D miniature diorama of a bright green sunlit courtyard with wooden benches and neat cottages surrounded by clear open sky while chaotic dark flyers blow away past the corner',
    tumblrVertical:
      'vertical poster composition showing a bold brass key snapping cleanly out of a heavy red plastic trap tag while radiant warm golden light floods upward across a rich dark backdrop',
    palette: 'fiery crimson (#ED1C24), radiant amber gold (#FFCF00), crisp bone highlights, and rich obsidian contrast',
    enContext: {
      category: 'Smart Living & Privacy',
      headline: 'Breaking free from bloated feeds and hidden fees',
      angle: 'Take back your time, income, and calm attention from loud platforms',
    },
    enTriggers: {
      devto: 'BREAK THE LOOP',
      telegraph: 'IS IT WORTH IT?',
      discord: 'NO WAY!',
      bluesky: 'OWN YOUR TIME',
      facebook: 'QUIET WINS',
      mastodon: 'CALM LIVING',
      tumblrTop: 'STOP SETTLING.',
      tumblrBottom: 'LIVE BETTER',
    },
  },
];

function simpleHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function cleanSnippet(raw: string, maxLen = 90): string {
  const oneLine = raw.replace(/\s+/g, ' ').trim();
  if (oneLine.length <= maxLen) return oneLine;
  return `${oneLine.slice(0, maxLen - 1).trim()}…`;
}

function buildRussianTrigger(article: ArticleItem): string {
  const cover = (article.coverText || '').trim();
  if (cover && /[а-яё]/i.test(cover) && cover.length <= 36) {
    return cover.toUpperCase();
  }
  const hook = (article.hook || '').trim();
  if (hook && /[а-яё]/i.test(hook) && hook.length <= 40) {
    return hook.toUpperCase();
  }
  const headline = (article.headline || article.topic || '').trim();
  const splitParts = headline.split(/[—:?!.]/).map((s) => s.trim()).filter(Boolean);
  const firstClause = splitParts[0] || headline;
  const words = firstClause.split(/\s+/).filter(Boolean).slice(0, 4);
  if (words.length === 0) return 'ПОЧЕМУ ТАК?';
  const joined = words.join(' ').toUpperCase();
  return /[!?]$/.test(joined) ? joined : `${joined}!`;
}

const CYRILLIC_RE = /[а-яёА-ЯЁ]/;

const CATEGORY_RU_TO_EN: Array<{ pattern: RegExp; en: string }> = [
  { pattern: /мастер|услуг|ремонт|профи/i, en: 'Local Craftsmen & Services' },
  { pattern: /сем[ья]|дет|родител/i, en: 'Family & Digital Wellbeing' },
  { pattern: /приват|данн|безопасн|конфид|замок/i, en: 'Privacy & Security' },
  { pattern: /реклам|маркет|таргет|шум/i, en: 'Advertising & Focus' },
  { pattern: /новост|медиа|лент/i, en: 'Calm News & Media' },
  { pattern: /почт|спам|письм/i, en: 'Email & Inbox' },
  { pattern: /календар|план|распис/i, en: 'Planning & Calendar' },
  { pattern: /журнал|дневник|заметк/i, en: 'Personal Journal' },
  { pattern: /мессендж|чат|переписк/i, en: 'Private Messaging' },
  { pattern: /сосед|город|сообщ/i, en: 'Local Community' },
  { pattern: /бизнес|деньг|доход|прибыл|финанс/i, en: 'Small Business & Income' },
  { pattern: /ии|нейросет|технолог/i, en: 'Human Voice & AI' },
  { pattern: /сервис|экосист/i, en: 'Everyday Services' },
];

function hasCyrillic(input: string): boolean {
  return CYRILLIC_RE.test(input);
}

function stripCyrillicFallback(text: string): string {
  if (!hasCyrillic(text)) return text;
  return text
    .replace(/[«»„“]/g, '"')
    .replace(/[а-яёА-ЯЁ]+/g, '')
    .replace(/""\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

function translateCategoryToEnglish(raw: string | undefined, fallback: string): string {
  const clean = (raw || '').trim();
  if (!clean) return fallback;
  if (!hasCyrillic(clean)) return cleanSnippet(clean, 48);
  const hit = CATEGORY_RU_TO_EN.find((entry) => entry.pattern.test(clean));
  return hit ? hit.en : fallback;
}

function buildArticleContextSummaryRu(article: ArticleItem): string {
  const pieces = [
    article.rubric || article.category ? `category "${article.rubric || article.category}"` : '',
    article.headline ? `headline context: "${cleanSnippet(article.headline, 72)}"` : '',
    article.hook || article.thesis
      ? `core angle: "${cleanSnippet(article.hook || article.thesis, 95)}"`
      : '',
  ].filter(Boolean);
  return pieces.join(', ');
}

function buildArticleCorpus(article: ArticleItem): string {
  return [
    article.headline,
    article.topic,
    article.rubric,
    article.category,
    article.hook,
    article.thesis,
    article.coverText,
    article.masterArticleRu?.slice(0, 500),
  ]
    .filter(Boolean)
    .join(' ');
}

function buildEnglishArticleContextSummary(
  article: ArticleItem,
  pack: ThemeVisualPack
): string {
  const corpus = buildArticleCorpus(article);
  const isAdsEatingProfit =
    /реклам|баннер|таргет/i.test(corpus) && /мастер|прибыл|доход|заказ|посредн|комисс/i.test(corpus);

  const enCategory = translateCategoryToEnglish(
    article.rubric || article.category,
    pack.enContext.category
  );

  const rawHeadlineEn = (article.headlineEn || '').trim();
  const enHeadline =
    rawHeadlineEn && !hasCyrillic(rawHeadlineEn)
      ? cleanSnippet(rawHeadlineEn, 78)
      : isAdsEatingProfit
        ? 'Why paid ads quietly eat a craftsman profit'
        : pack.enContext.headline;

  const rawSeoEn = (article.seoGeo?.primaryQueryEn || '').trim();
  const enAngle = isAdsEatingProfit
    ? 'Build real reputation and direct client trust instead of burning profit on ads'
    : rawSeoEn && !hasCyrillic(rawSeoEn) && rawSeoEn.length >= 10
      ? `Focused on ${cleanSnippet(rawSeoEn, 72)}`
      : pack.enContext.angle;

  return `category "${enCategory}", headline context: "${enHeadline}", core angle: "${enAngle}"`;
}

function deriveDynamicEnglishTrigger(
  article: ArticleItem,
  packFallback: string,
  specId: PlatformCoverSpec['id']
): string {
  const corpus = buildArticleCorpus(article);
  const isAdsEatingProfit =
    /реклам|баннер|таргет/i.test(corpus) && /мастер|прибыл|доход|заказ|посредн|комисс/i.test(corpus);

  if (isAdsEatingProfit) {
    const adTriggers: Record<Exclude<PlatformCoverSpec['id'], 'blogger'>, string> = {
      devto: 'ADS EAT YOUR PROFIT',
      telegraph: 'WHO GETS YOUR MARGIN?',
      discord: 'AD FEES HURT!',
      bluesky: 'WORK ON REPUTATION',
      facebook: 'STOP PAYING FOR ADS',
      mastodon: 'DIRECT TRUST',
      tumblr: 'ADS DRAIN PROFIT',
    };
    if (specId !== 'blogger') return adTriggers[specId];
  }

  const enCandidate = (article.headlineEn || '').trim();
  if (enCandidate && !hasCyrillic(enCandidate)) {
    const words = enCandidate.split(/\s+/).filter(Boolean).slice(0, 4).join(' ');
    if (words.length >= 4 && words.length <= 30) {
      return words.toUpperCase();
    }
  }
  return packFallback.toUpperCase();
}

function selectVisualPack(article: ArticleItem): ThemeVisualPack {
  const corpus = buildArticleCorpus(article);

  const matched = THEME_PACKS.find((p) => p.pattern.test(corpus));
  if (matched) return matched;

  const fallbackIdx = simpleHash(`${article.id}-${article.headline}`) % FALLBACK_VISUAL_ANGLES.length;
  return {
    key: `dynamic_${fallbackIdx}`,
    pattern: /.*/,
    ...FALLBACK_VISUAL_ANGLES[fallbackIdx],
  };
}

export function generatePlatformCoverPrompt(
  article: ArticleItem,
  spec: PlatformCoverSpec,
  mode: CoverPromptMode
): string {
  const pack = selectVisualPack(article);
  const ruArticleContext = buildArticleContextSummaryRu(article);
  const enArticleContext = buildEnglishArticleContextSummary(article, pack);
  const ruTrigger = buildRussianTrigger(article);
  const noTextTail =
    'completely text-free, no text, no letters, no words, no banners, no logos, no watermarks';

  const variantSeed = simpleHash(`${article.id}-${spec.id}-${article.topic}`);
  const lensFlavor = [
    'dramatic 24mm cinematic wide angle',
    'dynamic 35mm editorial lens',
    'punchy 50mm high-contrast depth of field',
    'bold low-angle heroic perspective',
  ][variantSeed % 4];

  const lightingFlavor = [
    'blazing volumetric rim light and flying warm sparks',
    'hard studio key light with saturated neon edge bounce',
    'crisp golden-hour backlight slicing through moody atmospheric haze',
    'dramatic theatrical spotlighting with electric high-contrast shadows',
  ][(variantSeed + 1) % 4];

  let prompt: string;

  switch (spec.id) {
    case 'blogger': {
      const base = `Explosive high-contrast YouTube-style cinematic 3D editorial poster, exact aspect ratio 16:9 (1280x720 pixels). Theme from article (${ruArticleContext}). Scene: ${pack.bloggerScene}. Camera: ${lensFlavor}, ${lightingFlavor}. Color palette: ${pack.palette}. Ultra-sharp photorealistic detail, rich emotional energy, high click-through visual hook.`;
      if (mode === 'text_free') {
        return `${base} Pure visual storytelling framing with generous clean breathing space, ${noTextTail}.`;
      }
      return `${base} Prominent bold tilted distressed uppercase headline banner painted on a vivid crimson-red and electric-yellow torn brush-stroke plaque on the upper-left. EXACT Russian Cyrillic text: "${ruTrigger}". Ensure razor-sharp, correctly spelled Cyrillic lettering, no extra text, no English words, no watermarks.`;
    }

    case 'devto': {
      const enHook = deriveDynamicEnglishTrigger(article, pack.enTriggers.devto, 'devto');
      const base = `Stylish high-contrast magazine cover art with cinematic 3D realism, exact aspect ratio 16:9 (1280x720 pixels). Theme from article (${enArticleContext}). Centered hero metaphor object: ${pack.devtoObject}. Shot with ${lensFlavor}, crisp editorial macro texture, ${lightingFlavor}. Palette: ${pack.palette}. Uncluttered dramatic backdrop, sharp visual punch.`;
      prompt =
        mode === 'text_free'
          ? `${base} Clean centered hero composition, ${noTextTail}.`
          : `${base} Crisp bold uppercase English magazine trigger headline on a sleek black-and-yellow angled tape strip near the top. EXACT English text on banner: "${enHook}". No Cyrillic letters. Ultra-legible English typography only, no watermarks.`;
      break;
    }

    case 'telegraph': {
      const enHook = deriveDynamicEnglishTrigger(article, pack.enTriggers.telegraph, 'telegraph');
      const base = `Expressive cinematic storytelling photograph with punchy 3D polish, exact aspect ratio 16:9 (1280x720 pixels). Theme from article (${enArticleContext}). Living human scene: ${pack.telegraphScene}. Camera: ${lensFlavor}, genuine raw human expression, ${lightingFlavor}. Palette: ${pack.palette}. Film-grade sharpness and emotional tension.`;
      prompt =
        mode === 'text_free'
          ? `${base} Natural widescreen storytelling composition, ${noTextTail}.`
          : `${base} Intriguing uppercase English question-hook framed on a torn high-contrast yellow-and-black paint banner across the lower-left. EXACT English text on banner: "${enHook}". No Cyrillic letters. Crisp legible English lettering only, no watermarks.`;
      break;
    }

    case 'discord': {
      const enHook = deriveDynamicEnglishTrigger(article, pack.enTriggers.discord, 'discord');
      const base = `Dynamic high-energy YouTube thumbnail style 3D artwork, exact aspect ratio 16:9 (1280x720 pixels). Theme from article (${enArticleContext}). Foreground extreme emotion shot: ${pack.discordEmotion}. Shot with ${lensFlavor}, dramatic diagonal motion, ${lightingFlavor}. Palette: ${pack.palette}. Maximum CTR shock-and-curiosity punch.`;
      prompt =
        mode === 'text_free'
          ? `${base} Explosive emotional framing with open negative space, ${noTextTail}.`
          : `${base} Giant punchy slanted uppercase English trigger text over a vivid blazing red-and-yellow brush slash on the side. EXACT English text on banner: "${enHook}". No Cyrillic letters. Ultra-bold high-contrast English lettering only, no watermarks.`;
      break;
    }

    case 'bluesky': {
      const enHook = deriveDynamicEnglishTrigger(article, pack.enTriggers.bluesky, 'bluesky');
      const base = `Bold minimalist high-impact editorial poster graphic with tactile 3D paper-and-light depth, exact aspect ratio 16:9 (1280x720 pixels). Theme from article (${enArticleContext}). Visual idea (only 1-2 dominant focal elements): ${pack.blueskyGraphic}. ${lightingFlavor}. Palette: ${pack.palette}. Unmistakable graphic punch even at tiny mobile preview size.`;
      prompt =
        mode === 'text_free'
          ? `${base} Pure iconic poster composition, ${noTextTail}.`
          : `${base} Short ultra-clean bold uppercase English slogan anchored boldly in the open space on a sharp black-or-yellow accent bar. EXACT English text on banner: "${enHook}". No Cyrillic letters. Razor-sharp English kerning only, no watermarks.`;
      break;
    }

    case 'facebook': {
      const enHook = deriveDynamicEnglishTrigger(article, pack.enTriggers.facebook, 'facebook');
      const base = `High-CTR square social poster in vivid photorealistic 3D editorial style, exact aspect ratio 1:1 (1080x1080 pixels). Theme from article (${enArticleContext}). Sharp problem-vs-solution life contrast: ${pack.facebookContrast}. Camera: ${lensFlavor}, ${lightingFlavor}. Palette: ${pack.palette}. Immediate scroll-stopping clarity on mobile feeds.`;
      prompt =
        mode === 'text_free'
          ? `${base} Balanced 1:1 square visual contrast scene, ${noTextTail}.`
          : `${base} Large bold uppercase English trigger headline slapped across a bright yellow-and-crimson brush banner spanning the upper band. EXACT English text on banner: "${enHook}". No Cyrillic letters. Crisp legible English lettering only, no watermarks.`;
      break;
    }

    case 'mastodon': {
      const enHook = deriveDynamicEnglishTrigger(article, pack.enTriggers.mastodon, 'mastodon');
      const base = `Clean square art poster crafted as a tactile isometric overhead 3D diorama, exact aspect ratio 1:1 (1080x1080 pixels). Theme from article (${enArticleContext}). Top-down miniature scene: ${pack.mastodonDiorama}. Crisp soft-edged daylight mixed with punchy warm rim highlights, exquisite physical miniature textures (wood, paper, matte plastic, glass). Palette: ${pack.palette}.`;
      prompt =
        mode === 'text_free'
          ? `${base} Uncluttered square overhead diorama framing, ${noTextTail}.`
          : `${base} Concise clean bold uppercase English title set neatly on a sharp matte-black and warm-yellow strip along the bottom edge. EXACT English text on banner: "${enHook}". No Cyrillic letters. Crisp English lettering only, no watermarks.`;
      break;
    }

    case 'tumblr': {
      const corpus = buildArticleCorpus(article);
      const isAdsEatingProfit =
        /реклам|баннер|таргет/i.test(corpus) &&
        /мастер|прибыл|доход|заказ|посредн|комисс/i.test(corpus);
      const enTop = isAdsEatingProfit ? 'ADS EAT PROFIT.' : pack.enTriggers.tumblrTop.toUpperCase();
      const enBottom = isAdsEatingProfit
        ? 'REAL WORK WINS'
        : deriveDynamicEnglishTrigger(article, pack.enTriggers.tumblrBottom, 'tumblr');
      const base = `Tall vertical magazine cover poster in bold cinematic Reels/Shorts aesthetic, exact aspect ratio 4:5 (1080x1350 pixels). Theme from article (${enArticleContext}). Vertical heroic scene: ${pack.tumblrVertical}. Shot with ${lensFlavor}, soaring top-to-bottom composition, ${lightingFlavor}. Palette: ${pack.palette}. Unforgettable editorial energy.`;
      prompt =
        mode === 'text_free'
          ? `${base} Dramatic vertical 4:5 editorial poster framing, ${noTextTail}.`
          : `${base} Bold stacked uppercase English cover typography on vibrant red and yellow torn brush plaques. EXACT English text on banner: top line "${enTop}", bottom line "${enBottom}". No Cyrillic letters. High-contrast crisp English lettering only, no watermarks.`;
      break;
    }
  }

  return stripCyrillicFallback(prompt);
}

export function buildAllPlatformCoverPrompts(
  article: ArticleItem,
  mode: CoverPromptMode
): Array<PlatformCoverSpec & { prompt: string; isOverridden: boolean }> {
  return PLATFORM_COVER_SPECS.map((spec) => {
    const overrideKey = `${spec.id}::${mode}`;
    const savedOverride = article.platformCoverPrompts?.[overrideKey];
    const isStaleCyrillicOverride =
      spec.lang === 'EN' && Boolean(savedOverride && hasCyrillic(savedOverride));
    const useOverride = Boolean(
      savedOverride && savedOverride.trim().length > 0 && !isStaleCyrillicOverride
    );
    return {
      ...spec,
      prompt: useOverride
        ? savedOverride!.trim()
        : generatePlatformCoverPrompt(article, spec, mode),
      isOverridden: useOverride,
    };
  });
}
