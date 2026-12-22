-- Metas diárias: dias anteriores à escolha das metas não podem ser marcados. Rodar à mão no SQL Editor, depois de 20261222_metas.sql.

drop policy if exists "users can insert own goal_checks" on public.goal_checks;
create policy "users can insert own goal_checks"
  on public.goal_checks for insert with check (
    auth.uid() = user_id
    and day between (now() at time zone 'America/Sao_Paulo')::date - 2
                and (now() at time zone 'America/Sao_Paulo')::date + 1
    and exists (
      select 1 from public.goal_months m
      where m.user_id = auth.uid() and m.month = date_trunc('month', day)::date
        and day >= (m.created_at at time zone 'America/Sao_Paulo')::date
    )
  );

-- array_length só olha a 1ª dimensão: sem isto um array 2D de 3 linhas passaria.
alter table public.goal_months drop constraint if exists goal_months_goals_1d;
alter table public.goal_months add constraint goal_months_goals_1d check (array_ndims(goals) = 1);

-- O início das metas vale pelo created_at: definido pelo servidor e imutável.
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
    -- o início das metas é a hora do servidor, não a enviada pelo cliente
    new.created_at := now();
    return new;
  end if;

  if new.goals is distinct from old.goals
     or new.user_id <> old.user_id
     or new.month <> old.month
     or new.created_at is distinct from old.created_at then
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
