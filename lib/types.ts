export type I18n = Record<string, string>;
export type Lang = 'ar' | 'en' | 'fr';

export interface Settings {
  name: I18n; slogan: I18n; footer: I18n; powered_by_text: I18n;
  show_powered_by: boolean;
  logo_url: string | null; header_url: string | null; background_url: string | null;
  primary_color: string; secondary_color: string; theme_mode: 'light' | 'dark';
  default_lang: Lang; active_langs: Lang[];
  currency: string; whatsapp: string | null;
  order_mode: 'site' | 'whatsapp' | 'both';
  dine_in_enabled: boolean; pickup_enabled: boolean; delivery_enabled: boolean;
  delivery_default_fee: number; min_order: number;
  extra: Record<string, unknown>;
}
