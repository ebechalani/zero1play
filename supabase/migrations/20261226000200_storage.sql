-- One public bucket holds everything the apps download:
--   files/<sha256>          pictures, sounds and manifests; never change
--   channels/<name>.json    points at the newest release
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content', 'content', true, 104857600, array[
  'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'application/json',
  'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/webm', 'video/mp4', 'video/webm'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Anyone can download a file whose address they know, because the bucket is
-- public. Listing the bucket stays limited to administrators.
create policy "administrators list content" on storage.objects
  for select to authenticated
  using (bucket_id = 'content' and (select public.is_admin()));

-- Administrators add files under their hash. There is no update and no delete
-- policy, so a published file can never be swapped. Channels are written by the
-- publish function with the service role.
create policy "administrators upload files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'content' and name ~ '^files/[a-f0-9]{64}$' and (select public.is_admin()));
