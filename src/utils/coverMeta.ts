import type { CoverAspectRatio, UploadedCoverImage } from '../types/pipeline';

export const COVER_ASPECT_RATIOS: CoverAspectRatio[] = ['16:9', '1:1', '4:5'];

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

export function getCoverAspectRatio(image: UploadedCoverImage): CoverAspectRatio {
  return image.aspectRatio || '16:9';
}

export function getCoverHasText(image: UploadedCoverImage): boolean {
  if (typeof image.hasText === 'boolean') return image.hasText;
  return detectHasTextFromFileName(image.name);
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
