'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function Login() {
  const r = useRouter();
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  async function submit() {
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password: pw });
    if (error) return setErr(error.message);
    r.replace('/admin'); r.refresh();
  }
  return (
    <main className="mx-auto mt-24 max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow dark:bg-neutral-900">
      <h1 className="text-xl font-bold">Admin</h1>
      <input className="w-full rounded-lg border p-2 dark:bg-neutral-800" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input className="w-full rounded-lg border p-2 dark:bg-neutral-800" type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button onClick={submit} className="w-full rounded-lg bg-primary p-2 text-white">Login</button>
    </main>
  );
}
