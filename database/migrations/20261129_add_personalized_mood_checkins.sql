-- Adds a separate mood table; original scores stay untouched.
create table if not exists public.mindspace_mood_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mood smallint not null check (mood between 1 and 5),
  answers jsonb not null check (jsonb_typeof(answers)='object'
    and answers->>'version'='2' and answers->>'mode' in ('quick','deep')),
  created_at timestamptz not null default now()
);
create index if not exists mood_checkins_owner_created_idx
  on public.mindspace_mood_checkins(user_id,created_at desc);
revoke all on public.mindspace_mood_checkins from public, anon;
grant select,insert,delete on public.mindspace_mood_checkins to authenticated;
alter table public.mindspace_mood_checkins enable row level security;
create policy mood_select_own on public.mindspace_mood_checkins for select to authenticated using ((select auth.uid())=user_id);
create policy mood_insert_own on public.mindspace_mood_checkins for insert to authenticated with check ((select auth.uid())=user_id);
create policy mood_delete_own on public.mindspace_mood_checkins for delete to authenticated using ((select auth.uid())=user_id);
