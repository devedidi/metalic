# تشغيل ونشر المشروع

## 1) قاعدة البيانات (Supabase)
1. أنشئ مشروعاً مجانياً على supabase.com.
2. SQL Editor ← الصق محتوى `supabase/schema.sql` ← Run.
3. Authentication ← Users ← Add user (بريدك وكلمة مرور قوية).
4. انسخ الـ UUID للمستخدم ثم نفّذ في SQL Editor:
   `insert into admins (user_id) values ('UUID-HERE');`
5. Project Settings ← API: انسخ `Project URL` و `anon public key`.

## 2) تشغيل محلي
```
cp .env.example .env.local   # ضع القيمتين
npm install
npm run dev
```
افتح http://localhost:3000 (الزبون) و http://localhost:3000/admin (الإدارة).

## 3) النشر عبر GitHub + Vercel
1. `git init && git add . && git commit -m "init"` ثم ارفعه إلى مستودع GitHub.
2. vercel.com ← Add New Project ← اختر المستودع.
3. Environment Variables: أضف `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Deploy. (Netlify: نفس الخطوات مع إضافة Next.js runtime تلقائياً.)
5. Supabase ← Authentication ← URL Configuration: ضع رابط موقعك في Site URL.

## الأمان
- لا تضع `service_role` في أي مكان بالمشروع.
- حماية الإدارة: `middleware.ts` + سياسات RLS + جدول `admins`.
