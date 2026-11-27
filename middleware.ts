import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Layer 1: block anonymous visitors from /admin. Layer 2 is RLS (is_admin()) in the database.
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (
          list: Array<{
            name: string;
            value: string;
            options?: Parameters<typeof res.cookies.set>[2];
          }>
        ) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          list.forEach(({ name, value, options }) =>
            res.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await sb.auth.getUser();
  const p = req.nextUrl.pathname;
  if (!user && p.startsWith('/admin')) {
    return NextResponse.redirect(new URL('/admin/login', req.url));
  }
  return res;
}

export const config = { matcher: ['/admin/:path*'] };
