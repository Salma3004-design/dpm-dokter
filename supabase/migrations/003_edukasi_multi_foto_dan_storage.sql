-- Edukasi: penulisnya admin ATAU dokter; satu artikel punya banyak foto (caption opsional).
alter table public.educations rename column doctor_id to author_id;
alter index if exists idx_educations_doctor rename to idx_educations_author;
alter table public.educations add column if not exists penulis_nama text;

drop policy if exists edu_dokter_all on public.educations;
drop policy if exists edu_admin_read on public.educations;
create policy edu_staff_all on public.educations for all
  using (public.is_admin() or public.is_dokter())
  with check (public.is_admin() or public.is_dokter());

create table public.education_photos (
  id           uuid primary key default gen_random_uuid(),
  education_id uuid not null references public.educations(id) on delete cascade,
  url          text not null,
  caption      text,
  urutan       int  not null default 0,
  created_at   timestamptz not null default now()
);
create index idx_education_photos on public.education_photos (education_id, urutan);
alter table public.education_photos enable row level security;

create policy edp_public_read on public.education_photos for select to anon, authenticated
  using (exists (select 1 from public.educations e where e.id = education_id and e.status = 'published'));
create policy edp_staff_all on public.education_photos for all
  using (public.is_admin() or public.is_dokter())
  with check (public.is_admin() or public.is_dokter());

-- Penyimpanan foto (publik dibaca, hanya admin/dokter yang boleh mengunggah/mengubah/menghapus)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy media_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (public.is_admin() or public.is_dokter()));
create policy media_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (public.is_admin() or public.is_dokter()))
  with check (bucket_id = 'media' and (public.is_admin() or public.is_dokter()));
create policy media_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (public.is_admin() or public.is_dokter()));
