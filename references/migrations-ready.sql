-- ============================================================
-- COZY TASKS — Migration completa
-- Execute no Supabase SQL Editor (ou via CLI)
-- ============================================================

-- ============================================================
-- 1. EXTENSÕES
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- 2. TABELAS
-- ============================================================

-- Perfis de usuário (1:1 com auth.users)
create table if not exists public.user_profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  google_calendar_enabled boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Colunas do Kanban
create table if not exists public.kanban_columns (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  color       text not null default '#2E4475',
  order_index integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Tarefas
create table if not exists public.tasks (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  kanban_column_id uuid references public.kanban_columns(id) on delete set null,
  title            text not null,
  description      text,
  status           text not null default 'todo'
                     check (status in ('todo', 'in_progress', 'done', 'cancelled')),
  priority         text not null default 'medium'
                     check (priority in ('low', 'medium', 'high', 'urgent')),
  due_date         date,
  google_event_id  text,
  order_index      integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Tags
create table if not exists public.tags (
  id      uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name    text not null,
  color   text not null default '#2E4475',
  created_at timestamptz not null default now()
);

-- Relação tarefas ↔ tags
create table if not exists public.task_tags (
  task_id uuid not null references public.tasks(id) on delete cascade,
  tag_id  uuid not null references public.tags(id) on delete cascade,
  primary key (task_id, tag_id)
);

-- ============================================================
-- 3. ÍNDICES
-- ============================================================
create index if not exists tasks_user_id_idx          on public.tasks(user_id);
create index if not exists tasks_kanban_column_id_idx on public.tasks(kanban_column_id);
create index if not exists tasks_status_idx           on public.tasks(status);
create index if not exists tasks_due_date_idx         on public.tasks(due_date);
create index if not exists kanban_columns_user_id_idx on public.kanban_columns(user_id);
create index if not exists tags_user_id_idx           on public.tags(user_id);

-- ============================================================
-- 4. TRIGGERS — updated_at automático
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create trigger kanban_columns_updated_at
  before update on public.kanban_columns
  for each row execute function public.set_updated_at();

create trigger user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

-- ============================================================
-- 5. TRIGGER — criar perfil automaticamente após signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.user_profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Habilitar RLS em todas as tabelas
alter table public.user_profiles  enable row level security;
alter table public.tasks           enable row level security;
alter table public.kanban_columns  enable row level security;
alter table public.tags            enable row level security;
alter table public.task_tags       enable row level security;

-- user_profiles: cada usuário vê e edita apenas o próprio perfil
create policy "users can view own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

create policy "users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = id);

create policy "users can insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = id);

-- tasks: cada usuário opera apenas nas próprias tarefas
create policy "users can select own tasks"
  on public.tasks for select
  using (auth.uid() = user_id);

create policy "users can insert own tasks"
  on public.tasks for insert
  with check (auth.uid() = user_id);

create policy "users can update own tasks"
  on public.tasks for update
  using (auth.uid() = user_id);

create policy "users can delete own tasks"
  on public.tasks for delete
  using (auth.uid() = user_id);

-- kanban_columns: cada usuário opera apenas nas próprias colunas
create policy "users can select own columns"
  on public.kanban_columns for select
  using (auth.uid() = user_id);

create policy "users can insert own columns"
  on public.kanban_columns for insert
  with check (auth.uid() = user_id);

create policy "users can update own columns"
  on public.kanban_columns for update
  using (auth.uid() = user_id);

create policy "users can delete own columns"
  on public.kanban_columns for delete
  using (auth.uid() = user_id);

-- tags: cada usuário opera apenas nas próprias tags
create policy "users can select own tags"
  on public.tags for select
  using (auth.uid() = user_id);

create policy "users can insert own tags"
  on public.tags for insert
  with check (auth.uid() = user_id);

create policy "users can update own tags"
  on public.tags for update
  using (auth.uid() = user_id);

create policy "users can delete own tags"
  on public.tags for delete
  using (auth.uid() = user_id);

-- task_tags: usuário acessa apenas tags das suas tarefas
create policy "users can select own task_tags"
  on public.task_tags for select
  using (exists (
    select 1 from public.tasks
    where tasks.id = task_tags.task_id
    and tasks.user_id = auth.uid()
  ));

create policy "users can insert own task_tags"
  on public.task_tags for insert
  with check (exists (
    select 1 from public.tasks
    where tasks.id = task_tags.task_id
    and tasks.user_id = auth.uid()
  ));

create policy "users can delete own task_tags"
  on public.task_tags for delete
  using (exists (
    select 1 from public.tasks
    where tasks.id = task_tags.task_id
    and tasks.user_id = auth.uid()
  ));
