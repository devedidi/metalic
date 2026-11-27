-- ============ Single-restaurant schema (Supabase / PostgreSQL) ============
-- Texts are jsonb {"ar":"","en":"","fr":""} so adding a language needs no migration.
create extension if not exists pgcrypto;

-- ---------- Admin identity ----------
create table admins (user_id uuid primary key references auth.users on delete cascade);
create function is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from admins where user_id = auth.uid()) $$;

-- ---------- Settings (exactly one row) ----------
create table settings (
  id int primary key default 1 check (id = 1),
  name jsonb not null default '{"ar":"مطعمي","en":"My Restaurant","fr":"Mon Restaurant"}',
  slogan jsonb not null default '{}',
  footer jsonb not null default '{}',
  powered_by_text jsonb not null default '{"en":"Powered by"}',
  show_powered_by boolean not null default true,
  logo_url text, header_url text, background_url text,
  primary_color text not null default '#d9480f',
  secondary_color text not null default '#ffd8a8',
  theme_mode text not null default 'light' check (theme_mode in ('light','dark')),
  default_lang text not null default 'ar',
  active_langs text[] not null default '{ar,en,fr}',
  currency text not null default 'DZD',
  whatsapp text,
  order_mode text not null default 'both' check (order_mode in ('site','whatsapp','both')),
  dine_in_enabled boolean not null default true,
  pickup_enabled boolean not null default true,
  delivery_enabled boolean not null default true,
  delivery_default_fee numeric(10,2) not null default 0,
  min_order numeric(10,2) not null default 0,
  extra jsonb not null default '{}',            -- room for future settings
  updated_at timestamptz not null default now()
);
insert into settings (id) values (1);

-- ---------- Menu ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  name jsonb not null, image_url text,
  sort int not null default 0, is_visible boolean not null default true
);
create table items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories on delete cascade,
  name jsonb not null, description jsonb not null default '{}',
  price numeric(10,2) not null check (price >= 0), image_url text,
  sort int not null default 0,
  is_visible boolean not null default true,      -- hidden = not shown at all
  is_available boolean not null default true     -- false = shown as "sold out"
);
create table option_groups (                     -- sizes / variants / add-ons
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items on delete cascade,
  name jsonb not null,
  kind text not null default 'addon' check (kind in ('size','variant','addon')),
  required boolean not null default false,
  multiple boolean not null default false,
  sort int not null default 0
);
create table options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references option_groups on delete cascade,
  name jsonb not null, price_delta numeric(10,2) not null default 0,
  is_available boolean not null default true, sort int not null default 0
);

-- ---------- Delivery ----------
create table delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name jsonb not null, fee numeric(10,2) not null default 0 check (fee >= 0),
  is_active boolean not null default true, sort int not null default 0
);

-- ---------- Orders ----------
create table orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity,
  type text not null check (type in ('dine_in','delivery','pickup')),
  status text not null default 'pending'
    check (status in ('pending','preparing','ready','completed','cancelled')),
  customer_name text, phone text, address text,
  zone_id uuid references delivery_zones on delete set null, zone_name text,
  table_number text, pickup_time timestamptz, notes text,
  subtotal numeric(10,2) not null default 0,
  delivery_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  channel text not null default 'site',
  created_at timestamptz not null default now()
);
create index on orders (created_at desc);
create index on orders (status);
create table order_items (                       -- snapshot: survives menu edits
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders on delete cascade,
  item_id uuid references items on delete set null,
  name text not null, unit_price numeric(10,2) not null, qty int not null check (qty > 0),
  options jsonb not null default '[]', notes text
);
create index on order_items (order_id);

-- ---------- Row Level Security ----------
alter table admins enable row level security;
alter table settings enable row level security;
alter table categories enable row level security;
alter table items enable row level security;
alter table option_groups enable row level security;
alter table options enable row level security;
alter table delivery_zones enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "admin all" on admins for all using (is_admin()) with check (is_admin());
create policy "public read" on settings for select using (true);
create policy "admin all" on settings for all using (is_admin()) with check (is_admin());
create policy "public read" on categories for select using (is_visible or is_admin());
create policy "admin all" on categories for all using (is_admin()) with check (is_admin());
create policy "public read" on items for select using (is_visible or is_admin());
create policy "admin all" on items for all using (is_admin()) with check (is_admin());
create policy "public read" on option_groups for select using (true);
create policy "admin all" on option_groups for all using (is_admin()) with check (is_admin());
create policy "public read" on options for select using (true);
create policy "admin all" on options for all using (is_admin()) with check (is_admin());
create policy "public read" on delivery_zones for select using (is_active or is_admin());
create policy "admin all" on delivery_zones for all using (is_admin()) with check (is_admin());
-- Customers can NOT read/write orders directly; they go through place_order().
create policy "admin all" on orders for all using (is_admin()) with check (is_admin());
create policy "admin all" on order_items for all using (is_admin()) with check (is_admin());

-- ---------- Secure order placement (prices recomputed server-side) ----------
create function place_order(p jsonb)
returns table (order_id uuid, order_number bigint, total numeric)
language plpgsql security definer set search_path = public as $$
declare
  s settings%rowtype; z delivery_zones%rowtype; r items%rowtype;
  v_type text := p->>'type'; v_fee numeric := 0; v_sub numeric := 0;
  v_oid uuid; v_num bigint; it jsonb; v_qty int; v_extra numeric; v_opts jsonb;
begin
  select * into s from settings where id = 1;
  if s.order_mode = 'whatsapp' then raise exception 'site orders disabled'; end if;
  if v_type not in ('dine_in','delivery','pickup')
     or (v_type = 'dine_in' and not s.dine_in_enabled)
     or (v_type = 'pickup' and not s.pickup_enabled)
     or (v_type = 'delivery' and not s.delivery_enabled) then
    raise exception 'order type not available';
  end if;
  if jsonb_array_length(coalesce(p->'items','[]')) = 0 then raise exception 'empty cart'; end if;

  if v_type = 'delivery' then
    if coalesce(p->>'phone','') !~ '^\+?[0-9 ]{8,15}$' then raise exception 'invalid phone'; end if;
    if coalesce(p->>'address','') = '' then raise exception 'address required'; end if;
    if nullif(p->>'zone_id','') is not null then
      select * into z from delivery_zones where id = (p->>'zone_id')::uuid and is_active;
      if not found then raise exception 'invalid zone'; end if;
      v_fee := z.fee;
    else v_fee := s.delivery_default_fee; end if;
  end if;

  insert into orders (type, customer_name, phone, address, zone_id, zone_name,
                      table_number, pickup_time, notes, delivery_fee, channel)
  values (v_type, left(p->>'name',80), left(p->>'phone',20), left(p->>'address',300),
          z.id, z.name->>coalesce(s.default_lang,'en'), left(p->>'table_number',20),
          nullif(p->>'pickup_time','')::timestamptz, left(p->>'notes',500), v_fee, 'site')
  returning id, number into v_oid, v_num;

  for it in select * from jsonb_array_elements(p->'items') loop
    select * into r from items where id = (it->>'item_id')::uuid and is_visible and is_available;
    if not found then raise exception 'item unavailable'; end if;
    v_qty := greatest(1, least(50, coalesce((it->>'qty')::int, 1)));
    select coalesce(sum(o.price_delta),0),
           coalesce(jsonb_agg(jsonb_build_object('name', o.name->>s.default_lang, 'price', o.price_delta)),'[]')
      into v_extra, v_opts
      from options o join option_groups g on g.id = o.group_id
     where g.item_id = r.id and o.is_available
       and o.id in (select x::uuid from jsonb_array_elements_text(coalesce(it->'option_ids','[]')) x);
    insert into order_items (order_id, item_id, name, unit_price, qty, options, notes)
    values (v_oid, r.id, r.name->>s.default_lang, r.price + v_extra, v_qty, v_opts, left(it->>'notes',200));
    v_sub := v_sub + (r.price + v_extra) * v_qty;
  end loop;

  if v_sub < s.min_order then raise exception 'below minimum order'; end if;
  update orders set subtotal = v_sub, total = v_sub + v_fee where id = v_oid;
  return query select v_oid, v_num, v_sub + v_fee;
end $$;
grant execute on function place_order(jsonb) to anon, authenticated;

-- ---------- Storage (images) ----------
insert into storage.buckets (id, name, public) values ('media','media',true) on conflict do nothing;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media admin write" on storage.objects for all
  using (bucket_id = 'media' and is_admin()) with check (bucket_id = 'media' and is_admin());

-- ---------- Realtime ----------
alter publication supabase_realtime add table orders, settings, categories, items, delivery_zones;

-- After creating your admin user in Auth → Users, run:
-- insert into admins (user_id) values ('<USER_UUID>');
