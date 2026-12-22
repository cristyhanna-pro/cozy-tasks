-- Product photos for the pantry. Column is nullable: items created before photos have none.
alter table public.stock_items add column if not exists photo_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stock-photos', 'stock-photos', false, 5242880, '{image/jpeg}')
on conflict (id) do nothing;

-- Each user reads and writes only inside their own folder: {user_id}/{uuid}.jpg
drop policy if exists "stock_photos_select_own" on storage.objects;
create policy "stock_photos_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'stock-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "stock_photos_insert_own" on storage.objects;
create policy "stock_photos_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'stock-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "stock_photos_update_own" on storage.objects;
create policy "stock_photos_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'stock-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'stock-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "stock_photos_delete_own" on storage.objects;
create policy "stock_photos_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'stock-photos' and (storage.foldername(name))[1] = auth.uid()::text);
