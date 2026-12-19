import type { ArticleItem, ComplianceChecks, SeoGeoData } from '../types/pipeline';

export const DEFAULT_COMPLIANCE_CHECKS: ComplianceChecks = {
  noSpam: true,
  honestHeadline: true,
  noPersonalData: true,
  uniqueText: true,
};

export function buildDefaultSeoGeo(
  article: Pick<ArticleItem, 'topic' | 'thesis' | 'headline' | 'coverText' | 'shieldText'>
): SeoGeoData {
  const cleanTopic = article.topic.trim() || 'цифровая приватность и экосистема без рекламы';
  const shortTopic = cleanTopic.replace(/[.,:;!?]+$/, '');

  return {
    primaryQueryRu: `${shortTopic.toLowerCase()} без рекламы и трекеров`,
    primaryQueryEn: `privacy by default ecosystem digital sovereignty calm tech`,
    tldr: `${article.thesis || shortTopic} ZION.CITY объединяет Семью, Журнал, Мессенджер, Почту, Календарь и Сервисы в модели «Централизованный профиль, контекстные модули» с локальным шифрованием и нулевой рекламной слежкой.`,
    faq: [
      `В: Чем ZION.CITY отличается от обычных соцсетей и мессенджеров?\nО: В ZION.CITY нет рекламных трекеров, перепродажи метаданных и накрученных рейтингов — профиль изолирован, а модули работают в своих контекстах.`,
      `В: Где хранятся личные заметки и семейные переписки?\nО: Данные защищены локальным шифрованием, и владелец сам решает, чем делиться с ближним кругом.`,
      `В: Как устроен поиск мастеров и услуг без посредников?\nО: Модуль «Сервисы» строит репутацию на реальных подтверждённых рекомендациях, без комиссий агрегаторов и купленных 5 звёзд.`,
    ].join('\n\n'),
    altDescriptions: [
      `16:9: ${article.coverText} — ${shortTopic}, высококонтрастный постер ZION.CITY с бейджем «${article.shieldText}»`,
      `1:1: Квадратная обложка ZION.CITY по теме «${shortTopic}», акцент на приватность и защиту данных`,
      `4:5: Вертикальный постер ZION.CITY без рекламного шума — ${article.shieldText}`,
    ].join('\n'),
  };
}

export function getResolvedSeoGeo(article: ArticleItem): SeoGeoData {
  return article.seoGeo ?? buildDefaultSeoGeo(article);
}

export function getResolvedComplianceChecks(article: ArticleItem): ComplianceChecks {
  return article.complianceChecks ?? { ...DEFAULT_COMPLIANCE_CHECKS };
}

export interface ComplianceResult {
  score: number; // 0..10
  level: 'low' | 'medium' | 'high';
  isBlocked: boolean; // score > 3
  reasons: string[];
  autoSignals: {
    noSpam: boolean;
    honestHeadline: boolean;
    noPersonalData: boolean;
    uniqueText: boolean;
  };
}

const SPAM_PHRASE_REGEX =
  /(купи\s+сейчас|срочно\s+жми|100%\s+гаранти|только\s+сегодня|быстрый\s+заработок|переходи\s+по\s+ссылке\s+прямо\s+сейчас|buy\s+now|limited\s+time\s+offer|act\s+now|click\s+here\s+immediately)/i;

const PHONE_REGEX = /(?:\+7|8)[\s\-()]*\d{3}[\s\-()]*\d{3}[\s\-()]*\d{2}[\s\-()]*\d{2}|\+\d{1,3}[\s\-()]*\d{3,4}[\s\-()]*\d{3,4}[\s\-()]*\d{2,4}/;
const CARD_REGEX = /\b\d{4}[\s\-]\d{4}[\s\-]\d{4}[\s\-]\d{4}\b/;
const PERSONAL_EMAIL_REGEX = /\b[a-z0-9._%+-]+@(?:gmail|yandex|mail|bk|list|inbox|icloud|yahoo|outlook)\.(?:com|ru|net)\b/i;

export function evaluateComplianceRisk(
  article: Pick<ArticleItem, 'headline' | 'masterArticleRu' | 'coverText'>,
  checks: ComplianceChecks
): ComplianceResult {
  const headline = article.headline || '';
  const body = article.masterArticleRu || '';
  const combined = `${headline}\n${body}`;
  const reasons: string[] = [];

  // Auto checks
  const exclamationMatches = combined.match(/!+/g) || [];
  const excessiveExclamations = exclamationMatches.length >= 6 || /!{3,}/.test(combined);
  const hasSpamPhrase = SPAM_PHRASE_REGEX.test(combined);
  const autoNoSpam = !excessiveExclamations && !hasSpamPhrase;

  const autoHonestHeadline =
    headline.trim().length > 0 &&
    headline.length <= 105 &&
    !/!{3,}|\?{3,}/.test(headline);

  const hasPhone = PHONE_REGEX.test(body);
  const hasCard = CARD_REGEX.test(body);
  const hasEmail = PERSONAL_EMAIL_REGEX.test(body);
  const autoNoPersonalData = !hasPhone && !hasCard && !hasEmail;

  const words = body.trim().split(/\s+/).filter(Boolean);
  const sentences = body
    .split(/[.!?]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 20);
  const uniqueSentences = new Set(sentences);
  const hasDuplicateSentences = sentences.length >= 3 && uniqueSentences.size < sentences.length;
  const autoUniqueText = words.length >= 40 && !hasDuplicateSentences;

  let score = 0;

  // Manual checklist risk (+2 per unchecked item)
  if (!checks.noSpam) {
    score += 2;
    reasons.push('Не подтверждён пункт «Нет спама»');
  }
  if (!checks.honestHeadline) {
    score += 2;
    reasons.push('Не подтверждён пункт «Честный заголовок»');
  }
  if (!checks.noPersonalData) {
    score += 2;
    reasons.push('Не подтверждён пункт «Нет реальных ПДн/телефонов»');
  }
  if (!checks.uniqueText) {
    score += 2;
    reasons.push('Не подтверждён пункт «Уникальность текста»');
  }

  // Objective automatic risk penalties
  if (hasSpamPhrase) {
    score += 2;
    reasons.push('Обнаружены агрессивные спам-триггеры в тексте');
  } else if (excessiveExclamations) {
    score += 1;
    reasons.push('Слишком много восклицательных знаков в тексте');
  }

  if (!autoHonestHeadline) {
    score += 1;
    reasons.push(
      headline.length > 105
        ? 'Заголовок длиннее 105 символов — риск обрезки и фильтрации'
        : 'Слишком резкая пунктуация или пустой заголовок'
    );
  }

  if (hasPhone || hasCard || hasEmail) {
    score += 3;
    const found: string[] = [];
    if (hasPhone) found.push('телефон');
    if (hasCard) found.push('номер карты');
    if (hasEmail) found.push('личный email');
    reasons.push(`В статье найдены возможные ПДн: ${found.join(', ')}`);
  }

  if (hasDuplicateSentences) {
    score += 2;
    reasons.push('В мастер-статье обнаружены дублирующиеся предложения');
  } else if (words.length < 40) {
    score += 1;
    reasons.push('Слишком короткий текст (меньше 40 слов) — риск фильтра «тонкий контент»');
  }

  const clamped = Math.min(10, score);
  const level: ComplianceResult['level'] =
    clamped > 6 ? 'high' : clamped > 3 ? 'medium' : 'low';

  return {
    score: clamped,
    level,
    isBlocked: clamped > 3,
    reasons,
    autoSignals: {
      noSpam: autoNoSpam,
      honestHeadline: autoHonestHeadline,
      noPersonalData: autoNoPersonalData,
      uniqueText: autoUniqueText,
    },
  };
}

export interface AiStopPhraseRule {
  phrase: string;
  suggestion: string;
}

export const AI_STOP_PHRASES: AiStopPhraseRule[] = [
  { phrase: 'в современном мире', suggestion: 'начните сразу с факта или конкретной ситуации' },
  { phrase: 'стоит отметить', suggestion: 'уберите вводную и скажите мысль напрямую' },
  { phrase: 'является ключевым', suggestion: 'замените на глагол: «решает», «определяет», «держит»' },
  { phrase: 'комплексное решение', suggestion: 'перечислите конкретно, что входит внутрь' },
  { phrase: 'в заключение', suggestion: 'перейдите к выводу или вопросу без штампа' },
  { phrase: 'не секрет, что', suggestion: 'удалите оборот и оставьте сам тезис' },
  { phrase: 'не секрет что', suggestion: 'удалите оборот и оставьте сам тезис' },
  { phrase: 'более того', suggestion: 'уберите или замените на «кроме того» / новую фразу' },
  { phrase: 'таким образом', suggestion: 'замените на «поэтому», «значит» или «в итоге»' },
  { phrase: 'давайте разберёмся', suggestion: 'перейдите к разбору без разогрева' },
  { phrase: 'давайте разберемся', suggestion: 'перейдите к разбору без разогрева' },
  { phrase: 'важно понимать', suggestion: 'оставьте только само важное утверждение' },
  { phrase: 'в эпоху цифровизации', suggestion: 'назовите конкретный сервис или привычку' },
  { phrase: 'неотъемлемой частью', suggestion: 'скажите проще: «частью» или «основой»' },
  { phrase: 'подводя итоги', suggestion: 'завершите конкретным действием или тезисом' },
  { phrase: 'в конечном счёте', suggestion: 'замените на «в итоге»' },
  { phrase: 'в конечном итоге', suggestion: 'замените на «в итоге»' },
  { phrase: 'следует подчеркнуть', suggestion: 'выделите мысль фактом, а не вводной' },
  { phrase: 'ключевой аспект', suggestion: 'назовите саму деталь или условие' },
  { phrase: 'на сегодняшний день', suggestion: 'замените на «сейчас» или удалите' },
  { phrase: 'уникальная возможность', suggestion: 'опишите измеримую пользу' },
  { phrase: 'революционный подход', suggestion: 'покажите, что именно работает иначе' },
  { phrase: 'инновационное решение', suggestion: 'опишите технологию простыми словами' },
  { phrase: 'delve', suggestion: 'replace with "explore", "check", or "break down"' },
  { phrase: 'seamless', suggestion: 'describe how it actually works without buzzwords' },
  { phrase: 'game-changer', suggestion: 'show the real before/after difference' },
  { phrase: 'game changer', suggestion: 'show the real before/after difference' },
  { phrase: 'in conclusion', suggestion: 'end directly with the takeaway' },
  { phrase: 'furthermore', suggestion: 'use "also" or split into a crisp sentence' },
  { phrase: 'moreover', suggestion: 'drop the filler transition' },
  { phrase: 'tapestry', suggestion: 'use plain, concrete wording' },
  { phrase: 'unlock the power', suggestion: 'say what users actually gain' },
  { phrase: 'cutting-edge', suggestion: 'name the concrete tech or result' },
  { phrase: 'revolutionize', suggestion: 'describe the specific shift' },
  { phrase: 'it is worth noting', suggestion: 'state the point directly' },
  { phrase: 'leverage', suggestion: 'use "use"' },
  { phrase: 'synergy', suggestion: 'explain how the parts work together' },
];

export interface AiTraceSegment {
  text: string;
  matched: boolean;
  suggestion?: string;
}

export interface AiTraceMatch {
  phrase: string;
  count: number;
  suggestion: string;
}

export interface AiTraceReport {
  totalHits: number;
  emDashCount: number;
  matches: AiTraceMatch[];
  segments: AiTraceSegment[];
  isClean: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function analyzeAiTraces(text: string): AiTraceReport {
  const source = text || '';
  const emDashCount = (source.match(/—/g) || []).length;

  const sortedRules = [...AI_STOP_PHRASES].sort((a, b) => b.phrase.length - a.phrase.length);
  const pattern = new RegExp(
    `(${sortedRules.map((r) => escapeRegExp(r.phrase)).join('|')})`,
    'gi'
  );

  const ruleMap = new Map<string, AiStopPhraseRule>();
  for (const r of sortedRules) {
    ruleMap.set(r.phrase.toLowerCase(), r);
  }

  const counts = new Map<string, AiTraceMatch>();
  const segments: AiTraceSegment[] = [];
  let lastIndex = 0;

  let m: RegExpExecArray | null;
  while ((m = pattern.exec(source)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ text: source.slice(lastIndex, m.index), matched: false });
    }
    const rawMatch = m[0];
    const key = rawMatch.toLowerCase();
    const rule = ruleMap.get(key);

    segments.push({
      text: rawMatch,
      matched: true,
      suggestion: rule?.suggestion,
    });

    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, {
        phrase: rule?.phrase || rawMatch,
        count: 1,
        suggestion: rule?.suggestion || 'замените на живую формулировку',
      });
    }

    lastIndex = m.index + rawMatch.length;
  }

  if (lastIndex < source.length) {
    segments.push({ text: source.slice(lastIndex), matched: false });
  }

  const matches = Array.from(counts.values()).sort((a, b) => b.count - a.count);
  const totalHits = matches.reduce((sum, item) => sum + item.count, 0);

  return {
    totalHits,
    emDashCount,
    matches,
    segments,
    isClean: totalHits === 0 && emDashCount <= 5,
  };
}
