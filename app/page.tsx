import { cookies } from 'next/headers';
import { getSettings } from '@/lib/data';
import { tr } from '@/lib/i18n';

// Temporary home: proves the DB → UI connection. Replaced by the full menu in step 2.
export default async function Home() {
  const s = await getSettings();

  if (!s) {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <p className="opacity-70">No settings found.</p>
      </main>
    );
  }

  const c = (await cookies()).get('lang')?.value;
  const activeLangs = Array.isArray(s.active_langs) ? s.active_langs : [];
  const lang = c && activeLangs.includes(c as any) ? c : (s.default_lang ?? 'en');

  return (
    <main className="mx-auto max-w-xl p-8 text-center">
      {s.logo_url && (
        <img
          src={s.logo_url}
          alt=""
          className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
        />
      )}
      <h1 className="text-3xl font-bold text-primary">{tr(s.name, lang)}</h1>
      <p className="mt-2 opacity-70">{tr(s.slogan, lang)}</p>
      {s.show_powered_by && (
        <p className="mt-10 text-xs opacity-50">{tr(s.powered_by_text, lang)}</p>
      )}
    </main>
  );
}
