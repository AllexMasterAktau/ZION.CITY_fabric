import type {
  ArticleItem,
  PlatformAdaptation,
  PlatformConfig,
  ShieldIconType,
} from '../types/pipeline';

export function buildUtmUrl(targetUrl: string, platformId: string, articleId: string): string {
  const cleanBase = (targetUrl || 'https://zioncity.app').trim();
  const separator = cleanBase.includes('?') ? '&' : '?';
  return `${cleanBase}${separator}utm_source=${encodeURIComponent(platformId)}&utm_campaign=${encodeURIComponent(articleId)}`;
}

function extractBodyParagraphs(masterText: string): string[] {
  return masterText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

function buildEnglishHook(article: Pick<ArticleItem, 'id' | 'headline' | 'topic' | 'thesis'>): {
  title: string;
  lead: string;
  bullets: string[];
  discussionQuestion: string;
} {
  const id = article.id;
  if (id === 'A-014' || /данн|утек|чат|шифр/i.test(article.topic + article.headline)) {
    return {
      title: 'Your chats are leaking metadata by default — here is what local-first architecture changes',
      lead: 'Most everyday messengers sell convenience while quietly profiling your social graph, work contacts, and family habits for ad-tech brokers.',
      bullets: [
        'Zero ad-tech trackers and zero behavioral profiling inside your personal journal and chats.',
        'One unified identity paired with isolated contextual modules: Family, Journal, Services, Messenger, Mail, and Calendar.',
        'Local-first encryption where your private archive stays yours — not training fuel for third-party ad networks.',
      ],
      discussionQuestion: 'Where do you draw the line between convenience and digital sovereignty in your daily stack?',
    };
  }
  if (id === 'A-015' || /реб[ёе]нок|сем|экран/i.test(article.topic + article.headline)) {
    return {
      title: 'Breaking the dopamine feed trap: designing a calm-tech space for families',
      lead: 'Algorithmic feeds optimize for screen addiction, pulling kids and parents into endless scroll loops filled with intrusive ads.',
      bullets: [
        'Calm tech without autoplay traps, behavioral dark patterns, or targeted ad banners.',
        'Dedicated Family module separated cleanly from public news and work tasks.',
        'Transparent tools that help households share schedules, notes, and safe local services without surveillance.',
      ],
      discussionQuestion: 'How are you protecting family attention from algorithmic feeds without banning technology altogether?',
    };
  }
  if (id === 'A-013' || /зв[ёе]зд|фейк|отзыв|мастер/i.test(article.topic + article.headline)) {
    return {
      title: 'Why 5-star review farms broke local trust — and how verified peer reputation fixes it',
      lead: 'Paid rating boosts and middleman commissions squeeze honest craftsmen while leaving customers guessing who is actually reliable.',
      bullets: [
        'Direct connection between neighbors and vetted local specialists with zero middleman markups.',
        'Reputation built on verified real-world work and community trust instead of bought 5-star bots.',
        'Craftspeople keep their margin and build lasting client relationships inside one transparent ecosystem.',
      ],
      discussionQuestion: 'How do you currently verify local service pros when online ratings feel astroturfed?',
    };
  }

  return {
    title: `Digital sovereignty in practice: ${article.topic}`,
    lead: article.thesis || 'Why privacy by default and zero ad-tech matter for everyday digital life.',
    bullets: [
      'Centralized profile with clean contextual modules (Family, Journal, Services, Messenger, Mail, Calendar).',
      'Privacy by default, local encryption, and zero third-party data resale.',
      'Direct community reputation without fake reviews or intrusive middlemen.',
    ],
    discussionQuestion: 'What is the biggest privacy or platform annoyance you would remove from your daily tools?',
  };
}

export function generateAdaptationText(
  article: Pick<
    ArticleItem,
    'id' | 'headline' | 'coverText' | 'shieldText' | 'topic' | 'thesis' | 'masterArticleRu' | 'targetUrl'
  >,
  platform: PlatformConfig
): string {
  const utm = buildUtmUrl(article.targetUrl, platform.id, article.id);
  const paragraphs = extractBodyParagraphs(article.masterArticleRu);
  const en = buildEnglishHook(article);

  switch (platform.id) {
    case 'blogger':
      return `${article.headline}\n\n${paragraphs.slice(0, 3).join('\n\n')}\n\nГлавный принцип ZION.CITY — приватность по умолчанию, локальное шифрование и прямая связь без посредников.\n\nПерейти в экосистему: ${utm}`;

    case 'discord':
      return `**${en.title}**\n\n${en.lead}\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n\nRead more & join the ZION.CITY community: ${utm}`;

    case 'bluesky':
      return `${en.title}\n\n${en.bullets[0]}\n\nDigital sovereignty without ad-tech noise: ${utm}`;

    case 'mastodon':
      return `${en.title}\n\n${en.lead}\n\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n\n#DigitalSovereignty #PrivacyByDefault #CalmTech\n${utm}`;

    case 'facebook':
      return `${en.title}\n\n${en.lead}\n\nZION.CITY brings Family, Journal, Messenger, Mail, Calendar, and vetted Services into one calm digital city with zero ads and zero trackers.\n\nLearn more: ${utm}`;

    case 'devto':
      return `---\ntitle: "${en.title}"\npublished: true\ntags: privacy, architecture, webdev, calmtech\n---\n\n${en.lead}\n\n## Why we built it this way\n\n- ${en.bullets[0]}\n- ${en.bullets[1]}\n- ${en.bullets[2]}\n\n${en.discussionQuestion}\n\nExplore ZION.CITY: ${utm}`;

    case 'telegraph':
      return `${en.title}\n\n${en.lead}\n\nKey takeaways:\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n• ${en.bullets[2]}\n\nFull ecosystem: ${utm}`;

    case 'tumblr':
      return `${en.title}\n\n${en.lead}\n\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n\n#zioncity #privacybydefault #calmtech #digitalsovereignty\n${utm}`;

    default:
      return `${platform.lang === 'RU' ? article.headline : en.title}\n\n${utm}`;
  }
}

export function buildAdaptationsForArticle(
  article: ArticleItem,
  platforms: PlatformConfig[],
  preserveExistingStatus = true
): Record<string, PlatformAdaptation> {
  const result: Record<string, PlatformAdaptation> = {};
  for (const platform of platforms) {
    if (!platform.enabled) continue;
    const prev = article.adaptations?.[platform.id];
    result[platform.id] = {
      platformId: platform.id,
      text: generateAdaptationText(article, platform),
      deliveryStatus: preserveExistingStatus && prev ? prev.deliveryStatus : 'Ожидает',
      publishedAt: preserveExistingStatus && prev ? prev.publishedAt : undefined,
    };
  }
  return result;
}

export const TEXT_FREE_SUFFIX =
  'no text, no letters, no watermarks, clean visual composition';

function buildSplitContrastProblemScene(topic: string): string {
  if (/данн|утек|чат|шифр|почт/i.test(topic)) {
    return 'an overwhelmed person surrounded by cracked smartphone screens leaking tangled red surveillance threads, fragmented message notifications, and noisy digital clutter under stormy red warning lights';
  }
  if (/реб[ёе]нок|сем|экран|дет/i.test(topic)) {
    return 'a stressed parent and child caught in the harsh red glare of a giant hypnotic scrolling screen radiating chaotic algorithmic noise and fractured floating feeds';
  }
  if (/деньг|комисс|посредн|доход|бизнес|мастер|отзыв|зв[ёе]зд/i.test(topic)) {
    return 'a frustrated skilled specialist surrounded by shattered fake five-star ratings, draining percentage traps, tangled ad-bid charts, and harsh red warning sparks';
  }
  return 'an overwhelmed person trapped amid cracked glowing screens, chaotic notification storms, and tangled tracking lines under tense red warning lights';
}

function buildSplitContrastFutureScene(topic: string): string {
  if (/данн|утек|чат|шифр|почт/i.test(topic)) {
    return 'a sunlit futuristic waterfront metropolis surrounded by lush greenery, confident people looking toward the golden horizon, a radiant holographic blue globe connected by glowing cyan encryption lines, and a monumental translucent glass padlock floating inside a glowing cyan ring';
  }
  if (/реб[ёе]нок|сем|экран|дет/i.test(topic)) {
    return 'a bright sunlit waterfront future city among parks and water, a joyful protected family looking toward the golden horizon inside a luminous electric cyan energy dome, and a glowing holographic blue globe with calm golden-cyan connection arcs';
  }
  if (/деньг|комисс|посредн|доход|бизнес|мастер|отзыв|зв[ёе]зд/i.test(topic)) {
    return 'a radiant sunlit futuristic city by the water filled with greenery, confident craftsmen and citizens shaking hands toward the golden horizon, a luminous holographic blue globe with verified trust networks, and rising golden growth beams';
  }
  return 'a bright sunlit futuristic waterfront metropolis surrounded by greenery, confident people gazing toward the golden horizon, and a radiant holographic blue globe pulsing with glowing cyan connection lines';
}

export function buildDeterministicCoverPrompts(params: {
  headline: string;
  coverText: string;
  shieldText: string;
  shieldIcon: ShieldIconType;
  topic: string;
}) {
  const { coverText, shieldText, shieldIcon, topic } = params;
  const problemSide = buildSplitContrastProblemScene(topic);
  const futureSide = buildSplitContrastFutureScene(topic);

  const sharedStyle =
    'Hyper-detailed photorealistic 3D digital art cinematic infographic poster for ZION.CITY in dramatic Split Contrast (problem vs future) composition. Color palette: deep sapphire blue (#061838 to #0B3B8C), radiant electric cyan (#00D4FF to #3CF2FF), warm sunset gold (#FFC83D), and dark stormy slate-graphite with rare neon red warning accents strictly on the problem side. Semi-transparent dark-blue glassmorphism UI cards floating in depth with crisp circular white linear icons (shield, people, globe, padlock, growth chart) inside glowing neon cyan and gold rings. Volumetric sunbeams, golden rim light, subtle cinematic lens flare, ultra-sharp focal depth, rich atmospheric perspective';

  const splitScene = `Split Contrast composition: on the left dark stormy side, ${problemSide}; transitioning across a glowing cyan-gold light seam into the right and center bright panoramic side featuring ${futureSide}`;

  return {
    prompt_16_9: `${sharedStyle}. Wide 16:9 cinematic poster, ratio 1920x1080. ${splitScene}. Bold crisp uppercase poster headline "${coverText}" rendered with clean luminous white-and-gold volumetric bevel on the upper center, translucent glassmorphism shield badge in the bottom right corner with a white ${shieldIcon} icon inside a neon cyan ring and short label "${shieldText}".`,
    prompt_1_1: `${sharedStyle}. Balanced square 1:1 composition, ratio 1080x1080. ${splitScene}, centered heroic depth framing ideal for social feeds. Clean bold uppercase headline "${coverText}" framed along the upper band, floating dark-blue glassmorphism badge at the bottom with a white ${shieldIcon} icon inside a glowing cyan-gold ring and label "${shieldText}".`,
    prompt_4_5: `${sharedStyle}. Vertical 4:5 poster composition, ratio 1080x1350. Dramatic stacked Split Contrast layout: dark stormy problem zone with ${problemSide} in the lower-left and towering sunlit futuristic waterfront city with ${futureSide} soaring upward into golden skybeams. Bold uppercase headline "${coverText}" in the upper third, glowing glassmorphism shield badge near the bottom with a white ${shieldIcon} icon and "${shieldText}".`,
    prompt_youtube_16_9: `Ultra-expressive high-contrast YouTube thumbnail poster, ratio 1920x1080, photorealistic 3D digital art. Dramatic emotional reaction close-up on the foreground bridging a dark stormy slate-graphite problem side (${problemSide}) against glowing neon cyan holographic screens and a luminous sunlit futuristic waterfront metropolis (#061838 to #0B3B8C with #00D4FF cyan and #FFC83D sunset gold sunbeams). Bold glowing yellow (#FFC83D) and crimson red brush banner hook reading "${coverText}", vibrant glowing directional arrows pointing toward the radiant blue holographic globe and breakthrough solution, floating glassmorphism badge with white ${shieldIcon} icon and "${shieldText}", intense rim light, lens flare, maximum CTR visual punch.`,
    prompt_text_free_16_9: `${sharedStyle}. Wide 16:9 cinematic poster, ratio 1920x1080. ${splitScene}. Pure symbolic visual storytelling without any signage or typography, ${TEXT_FREE_SUFFIX}.`,
  };
}

export function buildTextFreeVariant(
  rawPrompt: string,
  ratioLabel: string,
  fallbackBase?: string
): string {
  const source = (rawPrompt || fallbackBase || '').trim();
  const stripped = source
    .replace(/\b(?:reading|saying|text|label|headline|typography|banner hook reading)\s*"[^"]*"/gi, '')
    .replace(/"[^"]*"/g, '')
    .replace(/\b(?:bold crisp uppercase poster headline|clean bold uppercase headline|bold uppercase headline|massive tilted distressed uppercase typography|massive bold distressed uppercase text|huge angled distressed uppercase text|massive distressed uppercase headline|giant angled distressed uppercase headline|bold angled distressed uppercase headline|distressed-типографику)\b[^.,;]*/gi, '')
    .replace(/\bbold glowing yellow \(#FFC83D\) and crimson red brush banner hook\b[^.,;]*/gi, 'bold glowing yellow (#FFC83D) and crimson red dynamic light accents and directional energy arrows')
    .replace(/\bcompletely text-free,?\s*no letters,?\s*no logos,?\s*no watermarks\.?/gi, '')
    .replace(/\bno text,?\s*no letters,?\s*no watermarks,?\s*clean visual composition\.?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/,\s*\./g, '.')
    .replace(/[.,;\s]+$/, '')
    .trim();

  const needsRatioHint =
    ratioLabel && !stripped.toLowerCase().includes(ratioLabel.toLowerCase());
  const withRatio = needsRatioHint ? `${stripped}, ${ratioLabel}` : stripped;
  return `${withRatio}, ${TEXT_FREE_SUFFIX}.`;
}
