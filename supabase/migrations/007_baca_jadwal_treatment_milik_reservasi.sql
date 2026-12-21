-- Pasien tetap bisa membaca jadwal dan treatment dari reservasinya sendiri walau slot ditutup / treatment dinonaktifkan.
-- Dokter: hanya untuk reservasi yang Disetujui/Selesai.
create policy sch_own_reservation_read on public.schedules for select to authenticated using (
  exists (select 1 from public.reservations r where r.schedule_id = schedules.id
          and (r.patient_id = (select auth.uid())
               or (public.is_dokter() and r.status in ('disetujui', 'selesai')))));

create policy trt_own_reservation_read on public.treatments for select to authenticated using (
  exists (select 1 from public.reservations r where r.treatment_id = treatments.id
          and (r.patient_id = (select auth.uid())
               or (public.is_dokter() and r.status in ('disetujui', 'selesai')))));
