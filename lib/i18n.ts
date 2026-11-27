import type { I18n, Lang } from './types';
export const LANGS: Lang[] = ['ar', 'en', 'fr'];
export const isRtl = (l: string) => l === 'ar';
/** Pick text for a language with graceful fallback */
export const tr = (o: I18n | null | undefined, lang: string, def = 'en') =>
  (o && (o[lang] || o[def] || Object.values(o).find(Boolean))) || '';
