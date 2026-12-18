-- NutriFlow Clinical · Anexos na nuvem (PDF, PNG, JPEG até 5 MB)
-- Espaço PRIVADO 'attachments'. Cada usuário só acessa a própria pasta (<id do usuário>/<id do anexo>).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attachments', 'attachments', false, 5242880, array['application/pdf','image/png','image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf','image/png','image/jpeg'];

drop policy if exists attachments_select_own on storage.objects;
drop policy if exists attachments_insert_own on storage.objects;
drop policy if exists attachments_update_own on storage.objects;
drop policy if exists attachments_delete_own on storage.objects;

create policy attachments_select_own on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy attachments_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy attachments_update_own on storage.objects for update to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy attachments_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
