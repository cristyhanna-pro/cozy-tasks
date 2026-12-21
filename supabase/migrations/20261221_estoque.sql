-- Estoque: itens, histórico e inscrições push. Rodar à mão no SQL Editor do Supabase.
-- Reaproveita public.set_updated_at() (já existe no banco).

create table if not exists public.stock_items (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users on delete cascade,
  name             text not null,
  category         text,
  quantity         int not null default 0 check (quantity >= 0),
  days_per_unit    int not null check (days_per_unit > 0),
  min_quantity     int not null default 2 check (min_quantity >= 0),
  last_counted_on  date not null,
  last_notified_on date,
  buy_task_id      uuid references public.tasks(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.stock_events (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references auth.users on delete cascade,
  item_id                 uuid not null references public.stock_items(id) on delete cascade,
  type                    text not null check (type in ('compra','acabou','contagem')),
  quantity                int not null check (quantity >= 0),
  observed_days_per_unit  numeric,
  occurred_on             date not null,
  created_at              timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

create index if not exists stock_items_user_id_idx on public.stock_items(user_id);
create index if not exists stock_events_item_occurred_idx on public.stock_events(item_id, occurred_on desc);
create index if not exists push_subscriptions_user_id_idx on public.push_subscriptions(user_id);

drop trigger if exists stock_items_updated_at on public.stock_items;
create trigger stock_items_updated_at
  before update on public.stock_items
  for each row execute function public.set_updated_at();

alter table public.stock_items        enable row level security;
alter table public.stock_events       enable row level security;
alter table public.push_subscriptions enable row level security;

-- stock_items
drop policy if exists "users can select own stock_items" on public.stock_items;
create policy "users can select own stock_items"
  on public.stock_items for select using (auth.uid() = user_id);
drop policy if exists "users can insert own stock_items" on public.stock_items;
create policy "users can insert own stock_items"
  on public.stock_items for insert with check (auth.uid() = user_id);
drop policy if exists "users can update own stock_items" on public.stock_items;
create policy "users can update own stock_items"
  on public.stock_items for update using (auth.uid() = user_id);
drop policy if exists "users can delete own stock_items" on public.stock_items;
create policy "users can delete own stock_items"
  on public.stock_items for delete using (auth.uid() = user_id);

-- stock_events
drop policy if exists "users can select own stock_events" on public.stock_events;
create policy "users can select own stock_events"
  on public.stock_events for select using (auth.uid() = user_id);
drop policy if exists "users can insert own stock_events" on public.stock_events;
create policy "users can insert own stock_events"
  on public.stock_events for insert with check (auth.uid() = user_id);
drop policy if exists "users can update own stock_events" on public.stock_events;
create policy "users can update own stock_events"
  on public.stock_events for update using (auth.uid() = user_id);
drop policy if exists "users can delete own stock_events" on public.stock_events;
create policy "users can delete own stock_events"
  on public.stock_events for delete using (auth.uid() = user_id);

-- push_subscriptions
drop policy if exists "users can select own push_subscriptions" on public.push_subscriptions;
create policy "users can select own push_subscriptions"
  on public.push_subscriptions for select using (auth.uid() = user_id);
drop policy if exists "users can insert own push_subscriptions" on public.push_subscriptions;
create policy "users can insert own push_subscriptions"
  on public.push_subscriptions for insert with check (auth.uid() = user_id);
drop policy if exists "users can update own push_subscriptions" on public.push_subscriptions;
create policy "users can update own push_subscriptions"
  on public.push_subscriptions for update using (auth.uid() = user_id);
drop policy if exists "users can delete own push_subscriptions" on public.push_subscriptions;
create policy "users can delete own push_subscriptions"
  on public.push_subscriptions for delete using (auth.uid() = user_id);
