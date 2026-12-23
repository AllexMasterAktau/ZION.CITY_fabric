import type {
  CoverAspectRatio,
  CoverTargetChannel,
  UploadedCoverImage,
} from '../types/pipeline';

export const COVER_ASPECT_RATIOS: CoverAspectRatio[] = ['16:9', '1:1', '4:5'];

export const COVER_TARGET_CHANNEL_OPTIONS: {
  value: CoverTargetChannel;
  label: string;
}[] = [
  { value: 'auto', label: 'Автоподбор (по формату)' },
  { value: 'Google Blogger', label: 'Google Blogger (RU · 16:9)' },
  { value: 'Dev.to', label: 'Dev.to (EN · 16:9)' },
  { value: 'Telegraph', label: 'Telegraph (EN · 16:9)' },
  { value: 'Discord', label: 'Discord (EN · 16:9)' },
  { value: 'Bluesky', label: 'Bluesky (EN · 16:9)' },
  { value: 'Facebook', label: 'Facebook (EN · 1:1)' },
  { value: 'Mastodon', label: 'Mastodon (EN · 1:1)' },
  { value: 'Tumblr', label: 'Tumblr (EN · 4:5)' },
];

export function classifyAspectRatio(width: number, height: number): CoverAspectRatio {
  if (!width || !height) return '16:9';
  const ratio = width / height;
  if (ratio >= 1.4) return '16:9';
  if (ratio >= 0.9) return '1:1';
  return '4:5';
}

export function detectAspectRatioFromDataUrl(dataUrl: string): Promise<CoverAspectRatio> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve(classifyAspectRatio(img.naturalWidth, img.naturalHeight));
    };
    img.onerror = () => resolve('16:9');
    img.src = dataUrl;
  });
}

export function detectHasTextFromFileName(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (
    lower.includes('clean') ||
    lower.includes('notext') ||
    lower.includes('no-text') ||
    lower.includes('без_текста') ||
    /(^|[\s._-])без($|[\s._-])/i.test(lower) ||
    lower.includes('без')
  ) {
    return false;
  }
  return true;
}

export function detectTargetChannelFromFileName(fileName: string): CoverTargetChannel {
  const lower = fileName.toLowerCase();
  if (lower.includes('blogger')) return 'Google Blogger';
  if (lower.includes('telegraph') || lower.includes('telegra.ph')) return 'Telegraph';
  if (lower.includes('discord')) return 'Discord';
  if (lower.includes('bluesky') || lower.includes('bsky')) return 'Bluesky';
  if (
    lower.includes('facebook') ||
    /(^|[^a-zа-яё0-9])fb([^a-zа-яё0-9]|$)/i.test(lower)
  ) {
    return 'Facebook';
  }
  if (lower.includes('mastodon')) return 'Mastodon';
  if (lower.includes('tumblr')) return 'Tumblr';
  if (
    lower.includes('devto') ||
    lower.includes('dev.to') ||
    /(^|[^a-zа-яё0-9])dev([^a-zа-яё0-9]|$)/i.test(lower) ||
    lower.includes('dev_') ||
    lower.includes('_dev') ||
    lower.includes('dev-') ||
    lower.includes('-dev')
  ) {
    return 'Dev.to';
  }
  return 'auto';
}

export function getCoverAspectRatio(image: UploadedCoverImage): CoverAspectRatio {
  return image.aspectRatio || '16:9';
}

export function getCoverHasText(image: UploadedCoverImage): boolean {
  if (typeof image.hasText === 'boolean') return image.hasText;
  return detectHasTextFromFileName(image.name);
}

export function getCoverTargetChannel(image: UploadedCoverImage): CoverTargetChannel {
  return image.targetChannel || 'auto';
}

export const ALL_COVER_CHANNELS: Exclude<CoverTargetChannel, 'auto'>[] = [
  'Google Blogger',
  'Dev.to',
  'Telegraph',
  'Discord',
  'Bluesky',
  'Facebook',
  'Mastodon',
  'Tumblr',
];

function looksRussianFileName(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  const hasEnMarker = /(^|[^a-zа-яё0-9])(en|eng)([^a-zа-яё0-9]|$)/i.test(lower);
  if (hasEnMarker) return false;
  if (/[а-яё]/i.test(lower)) return true;
  if (lower.includes('blogger')) return true;
  return /(^|[^a-zа-яё0-9])(ru|рус)([^a-zа-яё0-9]|$)/i.test(lower);
}

/**
 * Assigns each uploaded image to a unique platform (strictly 1 image -> 1 channel, zero duplicates):
 * 1) Explicit filename match ("blogger", "dev", "telegraph", "discord", "bluesky", "facebook"/"fb", "mastodon", "tumblr")
 * 2) "Google Blogger" (RU · 16:9): free 16:9 image with Russian/Cyrillic/blogger marker and no "en"/"eng"
 * 3) "Tumblr" (EN · 4:5): free 4:5 image (fallback: free 1:1)
 * 4) "Facebook" & "Mastodon" (EN · 1:1): remaining free 1:1 images
 * 5) "Dev.to", "Telegraph", "Discord", "Bluesky" (EN · 16:9): remaining free 16:9 images
 * 6) Remaining unassigned platforms get any remaining unused images
 */
export function autoDistributeCoversToChannels(
  images: UploadedCoverImage[]
): UploadedCoverImage[] {
  if (images.length === 0) return images;

  const assignments = new Map<string, CoverTargetChannel>();
  const usedChannels = new Set<Exclude<CoverTargetChannel, 'auto'>>();
  const usedImageIds = new Set<string>();

  const assign = (img: UploadedCoverImage, channel: Exclude<CoverTargetChannel, 'auto'>) => {
    assignments.set(img.id, channel);
    usedChannels.add(channel);
    usedImageIds.add(img.id);
  };

  const getFreeImages = () => images.filter((img) => !usedImageIds.has(img.id));

  // Step 1: Explicit filename matches
  for (const img of images) {
    const detected = detectTargetChannelFromFileName(img.name);
    if (detected !== 'auto' && !usedChannels.has(detected)) {
      assign(img, detected);
    }
  }

  // Step 2: Google Blogger (RU · 16:9)
  if (!usedChannels.has('Google Blogger')) {
    const ruCandidate = getFreeImages().find(
      (img) => getCoverAspectRatio(img) === '16:9' && looksRussianFileName(img.name)
    );
    if (ruCandidate) {
      assign(ruCandidate, 'Google Blogger');
    }
  }

  // Step 3: Tumblr (EN · 4:5, fallback 1:1)
  if (!usedChannels.has('Tumblr')) {
    const verticalCandidate =
      getFreeImages().find((img) => getCoverAspectRatio(img) === '4:5') ||
      getFreeImages().find((img) => getCoverAspectRatio(img) === '1:1');
    if (verticalCandidate) {
      assign(verticalCandidate, 'Tumblr');
    }
  }

  // Step 4: Facebook & Mastodon (EN · 1:1)
  for (const ch of ['Facebook', 'Mastodon'] as const) {
    if (usedChannels.has(ch)) continue;
    const sqCandidate = getFreeImages().find((img) => getCoverAspectRatio(img) === '1:1');
    if (sqCandidate) {
      assign(sqCandidate, ch);
    }
  }

  // Step 5: Dev.to, Telegraph, Discord, Bluesky (EN · 16:9)
  for (const ch of ['Dev.to', 'Telegraph', 'Discord', 'Bluesky'] as const) {
    if (usedChannels.has(ch)) continue;
    const wideCandidate = getFreeImages().find((img) => getCoverAspectRatio(img) === '16:9');
    if (wideCandidate) {
      assign(wideCandidate, ch);
    }
  }

  // Step 6: Fill any remaining unassigned platforms with any remaining free images
  for (const ch of ALL_COVER_CHANNELS) {
    if (usedChannels.has(ch)) continue;
    const nextFree = getFreeImages()[0];
    if (!nextFree) break;
    assign(nextFree, ch);
  }

  return images.map((img) => ({
    ...img,
    targetChannel: assignments.get(img.id) || 'auto',
  }));
}

export function getCoverPlatformHint(
  aspectRatio: CoverAspectRatio,
  hasText: boolean
): string {
  if (aspectRatio === '16:9') {
    return hasText
      ? '16:9 · С текстом → Blogger, Telegraph, Discord'
      : '16:9 · Без текста → Dev.to, Bluesky';
  }
  if (aspectRatio === '1:1') {
    return hasText
      ? '1:1 · С текстом → Facebook, Mastodon'
      : '1:1 · Без текста → Facebook, Mastodon';
  }
  return hasText
    ? '4:5 · С текстом → Tumblr'
    : '4:5 · Без текста → Tumblr, мобильная лента';
}
