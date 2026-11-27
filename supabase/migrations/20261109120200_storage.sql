-- =============================================================================
-- 3. Storage: image buckets. Public read (via public URL), admin-only writes.
--    Size and MIME limits are enforced by Storage itself, not just file names.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('restaurant-images', 'restaurant-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('dish-images',       'dish-images',       true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- No SELECT policy: public buckets serve files by URL, and leaving SELECT out
-- stops anyone listing the bucket contents.
create policy "images: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('restaurant-images', 'dish-images') and (select public.is_admin()));

create policy "images: admin update" on storage.objects
  for update to authenticated
  using (bucket_id in ('restaurant-images', 'dish-images') and (select public.is_admin()))
  with check (bucket_id in ('restaurant-images', 'dish-images') and (select public.is_admin()));

create policy "images: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id in ('restaurant-images', 'dish-images') and (select public.is_admin()));
