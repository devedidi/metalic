import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';

// Placeholder dashboard (built fully in step 3). Already enforces the admins table.
export default async function Admin() {
  const sb = await supabaseServer();
  const { data: ok } = await sb.rpc('is_admin');
  if (!ok) redirect('/admin/login');
  return <main className="p-8"><h1 className="text-2xl font-bold">Dashboard ✓</h1></main>;
}
