-- Metas diárias: as 3 metas de cada mês e os dias marcados. Rodar à mão no SQL Editor do Supabase.

create table if not exists public.goal_months (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users on delete cascade,
  month              date not null check (extract(day from month) = 1),
  -- coalesce: array_length de '{}' é null, e check com null passa
  goals              text[] not null check (coalesce(array_length(goals, 1), 0) = 3),
  report             jsonb,
  report_written_at  timestamptz,
  created_at         timestamptz not null default now(),
  unique (user_id, month)
);

create table if not exists public.goal_checks (
  user_id     uuid not null references auth.users on delete cascade,
  day         date not null,
  goal_index  smallint not null check (goal_index between 0 and 2),
  created_at  timestamptz not null default now(),
  primary key (user_id, day, goal_index)
);

-- Metas e relatório não mudam depois de gravados; o relatório (= troféu) só em mês encerrado e perfeito.
create or replace function public.goal_months_lock()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- mês recém-criado nunca tem relatório; sem isto o insert pularia a regra do troféu
    if new.report is not null or new.report_written_at is not null then
      raise exception 'goal_months: report not allowed on insert';
    end if;
    if exists (select 1 from unnest(new.goals) g
               where g is null or length(btrim(g)) not between 1 and 60) then
      raise exception 'goal_months: each goal needs 1 to 60 characters';
    end if;
    return new;
  end if;

  if new.goals is distinct from old.goals
     or new.user_id <> old.user_id
     or new.month <> old.month then
    raise exception 'goal_months: goals, user_id and month are locked';
  end if;

  if old.report_written_at is not null then
    if new.report is distinct from old.report
       or new.report_written_at is distinct from old.report_written_at then
      raise exception 'goal_months: report is locked';
    end if;
  elsif new.report_written_at is not null or new.report is distinct from old.report then
    if new.report is null or new.report_written_at is null then
      raise exception 'goal_months: report and report_written_at go together';
    end if;
    if (now() at time zone 'America/Sao_Paulo')::date < (new.month + interval '1 month')::date then
      raise exception 'goal_months: month has not ended';
    end if;
    -- chave primária + goal_index 0..2: mês perfeito = 3 linhas por dia
    if (select count(*) from public.goal_checks c
        where c.user_id = new.user_id
          and c.day >= new.month
          and c.day < (new.month + interval '1 month')::date)
       <> 3 * ((new.month + interval '1 month')::date - new.month) then
      raise exception 'goal_months: month is not perfect';
    end if;
    -- horário do servidor, não o enviado pelo cliente
    new.report_written_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists goal_months_lock on public.goal_months;
create trigger goal_months_lock
  before insert or update on public.goal_months
  for each row execute function public.goal_months_lock();

alter table public.goal_months enable row level security;
alter table public.goal_checks enable row level security;

-- goal_months (sem delete)
drop policy if exists "users can select own goal_months" on public.goal_months;
create policy "users can select own goal_months"
  on public.goal_months for select using (auth.uid() = user_id);
drop policy if exists "users can insert own goal_months" on public.goal_months;
create policy "users can insert own goal_months"
  on public.goal_months for insert with check (auth.uid() = user_id);
drop policy if exists "users can update own goal_months" on public.goal_months;
create policy "users can update own goal_months"
  on public.goal_months for update using (auth.uid() = user_id);

-- goal_checks (sem update): marca/desmarca só de anteontem a amanhã, horário de São Paulo
drop policy if exists "users can select own goal_checks" on public.goal_checks;
create policy "users can select own goal_checks"
  on public.goal_checks for select using (auth.uid() = user_id);
drop policy if exists "users can insert own goal_checks" on public.goal_checks;
create policy "users can insert own goal_checks"
  on public.goal_checks for insert with check (
    auth.uid() = user_id
    and day between (now() at time zone 'America/Sao_Paulo')::date - 2
                and (now() at time zone 'America/Sao_Paulo')::date + 1
    and exists (
      select 1 from public.goal_months m
      where m.user_id = auth.uid() and m.month = date_trunc('month', day)::date
    )
  );
drop policy if exists "users can delete own goal_checks" on public.goal_checks;
create policy "users can delete own goal_checks"
  on public.goal_checks for delete using (
    auth.uid() = user_id
    and day between (now() at time zone 'America/Sao_Paulo')::date - 2
                and (now() at time zone 'America/Sao_Paulo')::date + 1
  );
