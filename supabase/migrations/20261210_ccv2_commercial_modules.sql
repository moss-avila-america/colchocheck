
-- ColchoCheck V2 · Core commercial modules for secured integration of ColchoCheck 2.
-- Data is not imported by this migration. Legacy accounts and passwords are untouched.
alter table public.ccv2_branches
  add column if not exists latitude double precision check(latitude between -90 and 90),
  add column if not exists longitude double precision check(longitude between -180 and 180),
  add column if not exists geofence_enabled boolean not null default false,
  add column if not exists geo_reference text,
  add column if not exists supervisor_name text,
  add column if not exists commercial_zone text;
create or replace function ccv2_private.can_edit_sales()
returns boolean language sql stable security definer set search_path=''
as $$
 select exists (select 1 from public.ccv2_profiles p
  where p.id=(select auth.uid()) and p.active and p.role in ('admin','ejecutivo'));
$$;
create or replace function ccv2_private.can_edit_schedule(target_user uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.ccv2_profiles p
 where p.id=(select auth.uid()) and p.active and
 (p.role in ('admin','ejecutivo') or
 (p.role='supervisor' and exists(
 select 1 from public.ccv2_profiles child
 where child.id=target_user and child.active and child.supervisor_id=p.id
 ))));
$$;
revoke all on function ccv2_private.can_edit_sales() from public,anon;
revoke all on function ccv2_private.can_edit_schedule(uuid) from public,anon;
grant execute on function ccv2_private.can_edit_sales() to authenticated;
grant execute on function ccv2_private.can_edit_schedule(uuid) to authenticated;

create table if not exists public.ccv2_sales (
 branch_id uuid not null references public.ccv2_branches(id) on delete cascade,
 period date not null,
 target_pieces numeric(12,3) not null default 0 check(target_pieces>=0),
 sold_pieces numeric(12,3) not null default 0 check(sold_pieces>=0),
 target_amount numeric(16,2) check(target_amount is null or target_amount>=0),
 sold_amount numeric(16,2) check(sold_amount is null or sold_amount>=0),
 cutoff_date date,
 source_label text not null default 'Carga administrativa',
 updated_at timestamptz not null default now(),
 updated_by uuid references public.ccv2_profiles(id),
 primary key(branch_id,period)
);
create table if not exists public.ccv2_schedule (
 id uuid primary key default gen_random_uuid(),
 promoter_id uuid not null references public.ccv2_profiles(id) on delete cascade,
 branch_id uuid not null references public.ccv2_branches(id) on delete cascade,
 visit_day date not null,
 planned_time time,
 type text not null default 'promotor' check(type in ('promotor','supervisor','garantia','capacitacion')),
 status text not null default 'programada' check(status in ('programada','cancelada','realizada')),
 notes text not null default '' check(char_length(notes)<=500),
 created_by uuid references public.ccv2_profiles(id),
 created_at timestamptz not null default now()
);
create index if not exists ccv2_schedule_user_day_idx on public.ccv2_schedule(promoter_id,visit_day desc);
create index if not exists ccv2_schedule_branch_day_idx on public.ccv2_schedule(branch_id,visit_day desc);
create table if not exists public.ccv2_warranties (
 id uuid primary key default gen_random_uuid(),
 folio text not null check(char_length(folio) between 2 and 100),
 branch_id uuid references public.ccv2_branches(id),
 reporter_id uuid not null references public.ccv2_profiles(id),
 customer_area text check(char_length(customer_area)<=200),
 observations text check(char_length(observations)<=1200),
 status text not null default 'pendiente' check(status in ('pendiente','en_revision','resuelta','cancelada')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists ccv2_warranties_reporter_created_idx on public.ccv2_warranties(reporter_id,created_at desc);
alter table public.ccv2_sales enable row level security;
alter table public.ccv2_schedule enable row level security;
alter table public.ccv2_warranties enable row level security;

create policy ccv2_sales_read on public.ccv2_sales for select to authenticated
using (ccv2_private.can_manage() or ccv2_private.can_visit_branch(branch_id));
create policy ccv2_sales_insert on public.ccv2_sales for insert to authenticated
with check(ccv2_private.can_edit_sales());
create policy ccv2_sales_update on public.ccv2_sales for update to authenticated
using(ccv2_private.can_edit_sales())
with check(ccv2_private.can_edit_sales());

create policy ccv2_schedule_read on public.ccv2_schedule for select to authenticated
using(ccv2_private.can_see_user(promoter_id));
create policy ccv2_schedule_insert on public.ccv2_schedule for insert to authenticated
with check (ccv2_private.can_edit_schedule(promoter_id) and ccv2_private.can_visit_branch(branch_id));
create policy ccv2_schedule_update on public.ccv2_schedule for update to authenticated
using(ccv2_private.can_edit_schedule(promoter_id))
with check(ccv2_private.can_edit_schedule(promoter_id) and ccv2_private.can_visit_branch(branch_id));
create policy ccv2_schedule_delete on public.ccv2_schedule for delete to authenticated
using(ccv2_private.can_edit_schedule(promoter_id));

create policy ccv2_warranties_read on public.ccv2_warranties for select to authenticated
using(ccv2_private.can_see_user(reporter_id));
create policy ccv2_warranties_insert on public.ccv2_warranties for insert to authenticated
with check(reporter_id=(select auth.uid()) and (branch_id is null or ccv2_private.can_visit_branch(branch_id)));
create policy ccv2_warranties_update on public.ccv2_warranties for update to authenticated
using(ccv2_private.can_edit_sales())
with check(ccv2_private.can_edit_sales());

grant select on public.ccv2_sales,public.ccv2_schedule,public.ccv2_warranties to authenticated;
grant insert,update on public.ccv2_sales,public.ccv2_schedule,public.ccv2_warranties to authenticated;
grant delete on public.ccv2_schedule to authenticated;
revoke all on public.ccv2_sales,public.ccv2_schedule,public.ccv2_warranties from anon;
