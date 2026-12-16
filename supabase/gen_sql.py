# يولّد schema.sql (للمراجعة فقط - الملف الناتج هو الذي يُشغَّل في Supabase)
STAFF = "public.is_staff()"
def cm(col="data->>'customerId'"): return f"({col}) = public.my_customer()"

TABLES = {
 # table: (select_using, insert_check, update_using, delete_using)
 'teams':         (STAFF, "public.has_perm('team','e')", "public.has_perm('team','e')", "public.has_perm('team','e')"),
 'customers':     (f"{STAFF} or id = public.my_customer()", "public.has_perm('customers','e')", "public.has_perm('customers','e')", "public.has_perm('customers','d')"),
 'buildings':     (f"{STAFF} or {cm()}", "public.has_perm('customers','e')", "public.has_perm('customers','e')", "public.has_perm('customers','d')"),
 'elevators':     (f"{STAFF} or {cm()}", STAFF, STAFF, "public.has_perm('elevators','d')"),
 'contracts':     (f"public.has_perm('contracts','v') or public.has_perm('visits','e') or {cm()}", "public.has_perm('contracts','e')", "public.has_perm('contracts','e')", "public.has_perm('contracts','d')"),
 'parts':         (STAFF, STAFF, STAFF, "public.has_perm('inventory','d')"),
 'part_moves':    (STAFF, STAFF, STAFF, None),
 'part_requests': (STAFF, STAFF, STAFF, "public.has_perm('inventory','d')"),
 'tickets':       (f"{STAFF} or {cm()}", f"{STAFF} or {cm()}", STAFF, "public.has_perm('tickets','d')"),
 'visits':        (f"{STAFF} or exists (select 1 from public.elevators e where e.id = visits.data->>'elevatorId' and (e.data->>'customerId') = public.my_customer())", STAFF, STAFF, "public.has_perm('visits','d')"),
 'complaints':    (f"{STAFF} or {cm()}", f"{STAFF} or {cm()}", STAFF, "public.has_perm('aftersales','d')"),
 'notifications': (f"{STAFF} or (data->'toUsers') ? auth.uid()::text", "public.me_active()", f"{STAFF} or (data->'toUsers') ? auth.uid()::text", None),
 'audit':         ("public.has_perm('audit','v')", "public.me_active()", None, None),
}

o = []
w = o.append
w("""-- =====================================================================
-- KAYAN SMART - قاعدة البيانات (Supabase)
-- شغّل هذا الملف كاملًا مرة واحدة: Supabase > SQL Editor > New query > Run
-- آمن لإعادة التشغيل (idempotent).
-- =====================================================================

-- ---------- 1) الملفات الشخصية للمستخدمين ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text,
  phone text,
  role text not null default 'technician'
    check (role in ('admin','maint_manager','supervisor','technician','cs','warehouse','accounts','customer')),
  active boolean not null default false,
  specialty jsonb not null default '[]'::jsonb,
  governorate text,
  team_id text,
  supervisor_id text,
  customer_id text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ---------- 2) الإعدادات (صف واحد) ----------
create table if not exists public.settings (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;

-- ---------- 3) جداول البيانات (كل مستند JSON بمعرّفه) ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['teams','customers','buildings','elevators','contracts','parts','part_moves','part_requests','tickets','visits','complaints','notifications','audit']
  loop
    execute format('create table if not exists public.%I (id text primary key, data jsonb not null, updated_at timestamptz not null default now())', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create index if not exists %I on public.%I (updated_at desc)', t || '_upd_idx', t);
    execute format('drop trigger if exists touch_updated_at on public.%I', t);
    execute format('create trigger touch_updated_at before insert or update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;
drop trigger if exists touch_updated_at on public.settings;
create trigger touch_updated_at before insert or update on public.settings for each row execute function public.touch_updated_at();

-- ---------- 4) دوال الصلاحيات ----------
create or replace function public.me_active() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select active from public.profiles where id = auth.uid()), false) $$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select case when active then role end from public.profiles where id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select active and role <> 'customer' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.my_customer() returns text
language sql stable security definer set search_path = public as $$
  select case when active and role = 'customer' then customer_id end from public.profiles where id = auth.uid() $$;

-- مصفوفة الصلاحيات المخزنة في جدول settings (قابلة للتعديل من التطبيق)
create or replace function public.has_perm(m text, a text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case
      when p.role = 'admin' then true
      else coalesce((select (s.data->'perms'->p.role->m) ? a from public.settings s where s.id = 'main'), false)
    end
    from public.profiles p where p.id = auth.uid() and p.active
  ), false) $$;

-- نبضة لإبقاء المشروع المجاني نشطًا (تُستدعى من GitHub Actions يوميًا)
create or replace function public.ping() returns timestamptz
language sql stable as $$ select now() $$;

-- ---------- 5) إنشاء الملف الشخصي عند التسجيل ----------
-- أول مستخدم يسجّل = المدير العام (مفعّل). الباقون ينتظرون التفعيل من المدير.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean;
begin
  first_user := not exists (select 1 from public.profiles);
  insert into public.profiles (id, name, email, phone, role, active)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''), new.email,
          coalesce(new.raw_user_meta_data->>'phone', ''),
          case when first_user then 'admin' else 'technician' end, first_user)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- حماية: تغيير الدور/التفعيل/ربط العميل يحتاج صلاحية إدارة المستخدمين
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;  -- من لوحة Supabase (SQL Editor)
  if (new.role is distinct from old.role or new.active is distinct from old.active
      or new.customer_id is distinct from old.customer_id or new.id is distinct from old.id)
     and not public.has_perm('users','e') then
    raise exception 'غير مسموح بتغيير الدور أو التفعيل';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

-- ---------- 6) سياسات الأمان (RLS) ----------
-- ملاحظة: Postgres يطبّق شرط الإضافة حتى على upsert، لذلك شرط الإضافة والتعديل متطابقان
-- في الجداول التي يحدّثها أكثر من دور (مثل حالة المصعد عند اعتماد التقرير).
-- الملفات الشخصية
drop policy if exists p_sel on public.profiles;
create policy p_sel on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
drop policy if exists p_upd on public.profiles;
create policy p_upd on public.profiles for update to authenticated
  using (public.has_perm('users','e') or public.has_perm('team','e'))
  with check (public.has_perm('users','e') or public.has_perm('team','e'));

-- الإعدادات
drop policy if exists p_sel on public.settings;
create policy p_sel on public.settings for select to authenticated using (public.me_active());
drop policy if exists p_ins on public.settings;
create policy p_ins on public.settings for insert to authenticated with check (public.has_perm('settings','e'));
drop policy if exists p_upd on public.settings;
create policy p_upd on public.settings for update to authenticated
  using (public.has_perm('settings','e')) with check (public.has_perm('settings','e'));
""")
for t,(s,i,u,d) in TABLES.items():
    w(f"-- {t}")
    for pol in ('p_sel','p_ins','p_upd','p_del'): w(f"drop policy if exists {pol} on public.{t};")
    w(f"create policy p_sel on public.{t} for select to authenticated using ({s});")
    if i: w(f"create policy p_ins on public.{t} for insert to authenticated with check ({i});")
    if u: w(f"create policy p_upd on public.{t} for update to authenticated using ({u}) with check ({u});")
    if d: w(f"create policy p_del on public.{t} for delete to authenticated using ({d});")
    w("")

w("""-- ---------- 7) الصلاحيات على مستوى الجداول (بدون وصول للزوار غير المسجلين) ----------
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.settings to authenticated;
""")
for t,(s,i,u,d) in TABLES.items():
    g = ['select'] + (['insert'] if i else []) + (['update'] if u else []) + (['delete'] if d else [])
    w(f"grant {', '.join(g)} on public.{t} to authenticated;")
w("""grant execute on function public.me_active(), public.my_role(), public.is_staff(), public.my_customer(), public.has_perm(text, text) to authenticated;
grant execute on function public.ping() to anon, authenticated;

-- ---------- 8) التحديث الفوري بين الأجهزة (Realtime) ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','settings','teams','customers','buildings','elevators','contracts','parts','part_moves','part_requests','tickets','visits','complaints','notifications','audit']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- 9) تخزين الصور والتوقيعات (خاص، للمستخدمين المفعّلين فقط) ----------
insert into storage.buckets (id, name, public) values ('media', 'media', false)
on conflict (id) do nothing;
drop policy if exists "kayan_media_select" on storage.objects;
create policy "kayan_media_select" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.me_active());
drop policy if exists "kayan_media_insert" on storage.objects;
create policy "kayan_media_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.me_active());
""")
open('schema.sql','w',encoding='utf8').write("\n".join(o))
print(len("\n".join(o).splitlines()),"lines")
