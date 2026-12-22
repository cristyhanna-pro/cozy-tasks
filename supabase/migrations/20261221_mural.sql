-- Mural de cartas: uma carta (foto) por tarefa concluída. Rodar à mão no SQL Editor do Supabase.

create table if not exists public.mural_cards (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users on delete cascade,
  photo_id    text not null,
  theme       text not null,
  golden      boolean not null default false,
  task_id     uuid references public.tasks(id) on delete set null,
  revealed_on date not null,
  created_at  timestamptz not null default now(),
  unique (user_id, photo_id)
);

create unique index if not exists mural_cards_task_uidx on public.mural_cards(task_id) where task_id is not null;
create unique index if not exists mural_cards_golden_uidx on public.mural_cards(user_id, revealed_on) where golden;
create index if not exists mural_cards_user_created_idx on public.mural_cards(user_id, created_at desc);

alter table public.mural_cards enable row level security;

drop policy if exists "users can select own mural_cards" on public.mural_cards;
create policy "users can select own mural_cards"
  on public.mural_cards for select using (auth.uid() = user_id);
drop policy if exists "users can insert own mural_cards" on public.mural_cards;
create policy "users can insert own mural_cards"
  on public.mural_cards for insert with check (auth.uid() = user_id);
drop policy if exists "users can update own mural_cards" on public.mural_cards;
create policy "users can update own mural_cards"
  on public.mural_cards for update using (auth.uid() = user_id);
drop policy if exists "users can delete own mural_cards" on public.mural_cards;
create policy "users can delete own mural_cards"
  on public.mural_cards for delete using (auth.uid() = user_id);
