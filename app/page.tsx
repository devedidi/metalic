import { cookies } from 'next/headers';
import { getSettings } from '@/lib/data';
import { tr } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

function safeTranslate(
  value: unknown,
  lang: string,
  fallback: string
): string {
  try {
    const input =
      value && typeof value === 'object'
        ? value
        : { en: fallback, ar: fallback };
    const result = tr(input as never, lang);
    return typeof result === 'string' && result.length > 0 ? result : fallback;
  } catch {
    return fallback;
  }
}

export default async function Home() {
  let s: Awaited<ReturnType<typeof getSettings>> | null = null;

  try {
    s = await getSettings();
  } catch {
    s = null;
  }

  if (!s || typeof s !== 'object') {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <p className="opacity-70">No settings found.</p>
      </main>
    );
  }

  const cookieStore = await cookies();
  const rawCookieLang = cookieStore.get('lang')?.value;
  const cookieLang = typeof rawCookieLang === 'string' ? rawCookieLang : undefined;

  const activeLangs = Array.isArray(s.active_langs)
    ? s.active_langs.filter((item): item is string => typeof item === 'string')
    : [];

  const defaultLang =
    typeof s.default_lang === 'string' && s.default_lang.length > 0
      ? s.default_lang
      : 'en';

  const lang =
    cookieLang && activeLangs.includes(cookieLang) ? cookieLang : defaultLang;

  const storeName = safeTranslate(s.name, lang, 'Store');
  const slogan = safeTranslate(s.slogan, lang, '');
  const poweredByText = safeTranslate(s.powered_by_text, lang, '');
  const logoUrl =
    typeof s.logo_url === 'string' && s.logo_url.length > 0
      ? s.logo_url
      : null;

  return (
    <main className="mx-auto max-w-xl p-8 text-center">
      {logoUrl && (
        <img
          src={logoUrl}
          alt={storeName}
          className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
        />
      )}
      <h1 className="text-3xl font-bold text-primary">{storeName}</h1>
      {slogan && <p className="mt-2 opacity-70">{slogan}</p>}
      {Boolean(s.show_powered_by) && poweredByText && (
        <p className="mt-10 text-xs opacity-50">{poweredByText}</p>
      )}
    </main>
  );
}
