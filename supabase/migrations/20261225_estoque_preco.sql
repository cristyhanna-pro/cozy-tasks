-- Preço por unidade de medida (R$ por un, kg ou L). Opcional: estima o gasto do estoque por mês.
alter table public.stock_items
  add column if not exists price numeric(10,2) check (price >= 0);
