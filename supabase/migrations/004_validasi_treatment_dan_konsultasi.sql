-- Validasi informasi medis treatment oleh dokter
alter table public.treatments
  add column if not exists validated_at timestamptz,
  add column if not exists validated_by uuid references public.users(id) on delete set null;
create index if not exists idx_treatments_validated_by on public.treatments (validated_by);

-- Dokter mengubah isi medis -> otomatis tervalidasi. Pengguna lain (admin) mengubahnya -> validasi dicabut.
create or replace function public.treatment_validasi_otomatis() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.manfaat, new.indikasi, new.prosedur, new.perhatian)
     is distinct from (old.manfaat, old.indikasi, old.prosedur, old.perhatian) then
    if public.is_dokter() then
      new.validated_at := now();
      new.validated_by := auth.uid();
    elsif auth.uid() is not null then
      new.validated_at := null;
      new.validated_by := null;
    end if;
  end if;
  return new;
end $$;

create trigger trg_treatments_validasi before update on public.treatments
  for each row execute function public.treatment_validasi_otomatis();
revoke all on function public.treatment_validasi_otomatis() from public, anon, authenticated;

-- Pesan konsultasi hanya boleh dikirim ke konsultasi yang masih terbuka
drop policy if exists msg_member_ins on public.consultation_messages;
create policy msg_member_ins on public.consultation_messages for insert with check (
  sender_id = (select auth.uid()) and exists (
    select 1 from public.consultations c
    where c.id = consultation_id and c.status = 'terbuka'
      and (c.patient_id = (select auth.uid()) or c.doctor_id = (select auth.uid()))));
