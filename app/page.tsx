import { cookies } from 'next/headers';
import { getSettings } from '@/lib/data';
import { tr } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const s = await getSettings();

  if (!s) {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <p className="opacity-70">No settings found.</p>
      </main>
    );
  }

  const cookieStore = await cookies();
  const c = cookieStore.get('lang')?.value;
  const activeLangs = Array.isArray(s.active_langs) ? s.active_langs : [];
  const defaultLang = s.default_lang || 'en';
  const lang = c && activeLangs.includes(c as any) ? c : defaultLang;

  return (
    <main className="mx-auto max-w-xl p-8 text-center">
      {s.logo_url && (
        <img
          src={s.logo_url}
          alt=""
          className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
        />
      )}
      <h1 className="text-3xl font-bold text-primary">
        {tr(s.name ?? { en: 'Store' }, lang)}
      </h1>
      <p className="mt-2 opacity-70">
        {tr(s.slogan ?? { en: '' }, lang)}
      </p>
      {s.show_powered_by && (
        <p className="mt-10 text-xs opacity-50">
          {tr(s.powered_by_text ?? { en: '' }, lang)}
        </p>
      )}
    </main>
  );
}
