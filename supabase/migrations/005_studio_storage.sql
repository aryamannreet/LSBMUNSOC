-- Visual Admin Studio: public media bucket for images and PDFs.
-- Reads are public (the bucket is public); writes are limited to staff.
-- SVG is deliberately excluded: it can carry script.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.is_content_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in ('super_admin', 'event_editor')
  );
$$;

revoke all on function public.is_content_staff() from public;
grant execute on function public.is_content_staff() to authenticated;

create policy site_media_staff_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and public.is_content_staff());

create policy site_media_staff_update on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media' and public.is_content_staff())
  with check (bucket_id = 'site-media' and public.is_content_staff());

create policy site_media_staff_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and public.is_content_staff());
