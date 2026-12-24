-- Estoque: medida por item (un, kg, L) e quantidades decimais (kg de carne, pasta de dente quase no fim).
-- Só de ida: voltar para int exige arredondar as frações. Aplicar antes do deploy (o código antigo lê numeric sem problema).
alter table public.stock_items
  add column if not exists unit text not null default 'un' check (unit in ('un', 'kg', 'L')),
  alter column quantity type numeric(10,2),
  alter column min_quantity type numeric(10,2);

alter table public.stock_events
  alter column quantity type numeric(10,2);
