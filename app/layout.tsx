import './globals.css';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getSettings } from '@/lib/data';
import { isRtl, tr } from '@/lib/i18n';

export const dynamic = 'force-dynamic'; // always read fresh settings

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: tr(s.name, s.default_lang), icons: s.logo_url ? { icon: s.logo_url } : undefined };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const c = (await cookies()).get('lang')?.value;
  const lang = c && s.active_langs.includes(c as any) ? c : s.default_lang;
  return (
    <html lang={lang} dir={isRtl(lang) ? 'rtl' : 'ltr'} className={s.theme_mode === 'dark' ? 'dark' : ''}
      style={{ '--p': s.primary_color, '--s': s.secondary_color } as React.CSSProperties}>
      <body style={s.background_url ? { backgroundImage: `url(${s.background_url})`, backgroundSize: 'cover', backgroundAttachment: 'fixed' } : undefined}>
        {children}
      </body>
    </html>
  );
}
