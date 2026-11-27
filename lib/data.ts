import { supabaseServer } from './supabase/server';
import type { Settings } from './types';

export async function getSettings(): Promise<Settings> {
  const sb = await supabaseServer();
  const { data } = await sb.from('settings').select('*').eq('id', 1).single();
  return data as Settings;
}
