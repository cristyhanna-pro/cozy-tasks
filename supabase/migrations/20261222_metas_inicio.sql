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
