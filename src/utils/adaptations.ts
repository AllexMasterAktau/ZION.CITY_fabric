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

function stripShoutyHeadline(headline: string): string {
  return headline
    .replace(/\?\!/g, '?')
    .replace(/!/g, '')
    .split(' ')
    .map((word, index) => {
      if (index === 0) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      if (word === word.toUpperCase() && word.length > 2 && /[А-ЯA-Z]/.test(word)) {
        return word.toLowerCase();
      }
      return word;
    })
    .join(' ');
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
  const firstPara = paragraphs[0] || article.thesis;
  const calmHeadline = stripShoutyHeadline(article.headline);
  const en = buildEnglishHook(article);

  switch (platform.id) {
    case 'blogger':
      return `${article.headline}\n\n${paragraphs.slice(0, 3).join('\n\n')}\n\nГлавный принцип ZION.CITY — приватность по умолчанию, локальное шифрование и прямая связь без посредников.\n\nПерейти в экосистему: ${utm}`;

    case 'habr':
      return `${calmHeadline}\n\n${firstPara}\n\nТехнический и продуктовый контекст: вместо монолитной ленты с рекламными трекерами мы используем модель «Централизованный профиль + контекстные модули» с локальным шифрованием пользовательских данных и прозрачной репутацией без накруток.\n\nБудем рады конструктивной дискуссии в комментариях: какие архитектурные компромиссы вы видите в локально-ориентированных экосистемах?\n\nДетали проекта: ${utm}`;

    case 'pikabu':
      return `${article.headline}\n\nКоротко о наболевшем: ${firstPara}\n\nВ ZION.CITY сделали ставку на честную репутацию без накрученных звёзд, отсутствие рекламы и прямую связь между людьми. Без «эффективных» посредников.\n\nПочитать и обсудить: ${utm}`;

    case 'discord':
      return `**${en.title}**\n\n${en.lead}\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n\nRead more & join the ZION.CITY community: ${utm}`;

    case 'bluesky':
      return `${en.title}\n\n${en.bullets[0]}\n\nDigital sovereignty without ad-tech noise: ${utm}`;

    case 'mastodon':
      return `${en.title}\n\n${en.lead}\n\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n\n#DigitalSovereignty #PrivacyByDefault #CalmTech\n${utm}`;

    case 'linkedin':
      return `${en.title}\n\n${en.lead}\n\nKey principles behind ZION.CITY's architecture:\n1. ${en.bullets[0]}\n2. ${en.bullets[1]}\n3. ${en.bullets[2]}\n\n${en.discussionQuestion}\n\nExplore ZION.CITY: ${utm}`;

    case 'facebook':
      return `${en.title}\n\n${en.lead}\n\nZION.CITY brings Family, Journal, Messenger, Mail, Calendar, and vetted Services into one calm digital city with zero ads and zero trackers.\n\nLearn more: ${utm}`;

    case 'devto':
      return `---\ntitle: "${en.title}"\npublished: true\ntags: privacy, architecture, webdev, calmtech\n---\n\n${en.lead}\n\n## Why we built it this way\n\n- ${en.bullets[0]}\n- ${en.bullets[1]}\n- ${en.bullets[2]}\n\n${en.discussionQuestion}\n\nExplore ZION.CITY: ${utm}`;

    case 'telegraph':
      return `${en.title}\n\n${en.lead}\n\nKey takeaways:\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n• ${en.bullets[2]}\n\nFull ecosystem: ${utm}`;

    case 'tumblr':
      return `${en.title}\n\n${en.lead}\n\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n\n#zioncity #privacybydefault #calmtech #digitalsovereignty\n${utm}`;

    case 'reddit':
      return `${en.title}\n\n${en.lead}\n\nIn ZION.CITY we are testing a "centralized profile, contextual modules" setup (Family, Journal, Services, Messenger, Mail, Calendar) with privacy by default, local encryption, and zero ad-tech.\n\n${en.discussionQuestion}\n\nProject link for context: ${utm}`;

    case 'medium':
      return `# ${en.title}\n\n${en.lead}\n\n- ${en.bullets[0]}\n- ${en.bullets[1]}\n- ${en.bullets[2]}\n\nRead the full blueprint and try ZION.CITY: ${utm}`;

    case 'substack':
      return `${en.title}\n\n${en.lead}\n\nToday's dispatch looks at why calm tech and digital sovereignty require rethinking how profiles, private journals, and local trust work together:\n\n• ${en.bullets[0]}\n• ${en.bullets[1]}\n• ${en.bullets[2]}\n\nRead on ZION.CITY: ${utm}`;

    case 'x':
      return `${en.title}\n\nNo ads. No trackers. No fake reviews.\n${utm}`;

    case 'producthunt':
      return `${en.title} — ZION.CITY unifies Family, Journal, Services, Messenger, Mail & Calendar with privacy by default and zero ad-tech. Check it out: ${utm}`;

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

export function buildDeterministicCoverPrompts(params: {
  headline: string;
  coverText: string;
  shieldText: string;
  shieldIcon: ShieldIconType;
  topic: string;
}) {
  const { coverText, shieldText, shieldIcon, topic } = params;
  const visualMetaphor = /данн|утек|чат|шифр/i.test(topic)
    ? 'a shocked person staring at a glowing cracked smartphone spewing tangled red surveillance wires and flying message envelopes, protected by a heavy golden titanium padlock snapping shut'
    : /реб[ёе]нок|сем|экран/i.test(topic)
      ? 'a worried parent shielding a child from a towering hypnotic smartphone screen radiating chaotic red glitch waves, surrounded by a glowing electric cyan protective dome'
      : 'five giant fake golden 3D review stars shattering mid-air under a heavy crimson stamp while a confident skilled specialist extends a bright trustworthy handshake';

  const baseScene = `Explosive high-contrast YouTube thumbnail poster in gritty grunge comic-realism style, ${visualMetaphor}, deep dark charcoal textured grunge backdrop with ink splatters and dynamic light rays, torn neon yellow (#FFE600) and blazing crimson (#FF001E) paint-brush banners with electric cyan (#00E5FF) rim light, flying sparks and debris, maximum sharpness and punchy contrast`;

  return {
    prompt_16_9: `${baseScene}, 16:9 widescreen composition, massive tilted distressed uppercase typography reading "${coverText}" over a ripped neon yellow brush stroke, glowing metallic shield emblem in the bottom right corner with a crisp white ${shieldIcon} icon and bold text "${shieldText}".`,
    prompt_1_1: `${baseScene}, 1:1 square social feed framing with tight centered subject, massive bold distressed uppercase text "${coverText}" across a blazing crimson and neon yellow paint slash at the top, glowing shield badge in the bottom corner featuring a white ${shieldIcon} icon and "${shieldText}".`,
    prompt_4_5: `${baseScene}, 4:5 vertical poster framing, towering dynamic vertical composition with dramatic top-to-bottom rim lighting in hot magenta (#FF007A) and lime (#7DFF00), giant angled distressed headline "${coverText}" in the upper third, glowing metallic shield emblem at the bottom with a white ${shieldIcon} icon and "${shieldText}".`,
    prompt_text_free_16_9: `${baseScene}, 16:9 universal widescreen scene, completely text-free, no letters, no logos, no watermarks.`,
  };
}
