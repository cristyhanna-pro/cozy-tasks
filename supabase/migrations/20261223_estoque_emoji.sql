-- Emoji shown on each pantry item's level bar. Null means the default heart.
alter table public.stock_items add column if not exists emoji text;
