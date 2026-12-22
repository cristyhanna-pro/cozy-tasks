-- Recorrência em dias úteis (seg a sex).
alter table public.tasks drop constraint if exists tasks_recurrence_check;
alter table public.tasks add constraint tasks_recurrence_check
  check (recurrence = any (array['daily', 'weekdays', 'weekly', 'monthly', 'custom']));
