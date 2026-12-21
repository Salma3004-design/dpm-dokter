-- 1. Slot yang jam mulainya sudah lewat tidak tampil dan tidak bisa dipesan pasien (admin tetap boleh untuk walk-in).
--    (Fungsi get_available_schedules dan submit_reservation diganti; lihat versi yang berjalan di database.)
-- 2. Pasien membatalkan pengajuannya sendiri (hanya yang Menunggu/Disetujui).
create or replace function public.cancel_my_reservation(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_rsv public.reservations;
begin
  if auth.uid() is null then raise exception 'Anda harus login' using errcode = '28000'; end if;
  select * into v_rsv from public.reservations where id = p_id and patient_id = auth.uid() for update;
  if not found then raise exception 'Reservasi tidak ditemukan'; end if;
  if v_rsv.status not in ('menunggu', 'disetujui') then raise exception 'Reservasi ini tidak dapat dibatalkan'; end if;
  update public.reservations set status = 'dibatalkan' where id = p_id;
end $$;

revoke all on function public.cancel_my_reservation(uuid) from public, anon;
grant execute on function public.cancel_my_reservation(uuid) to authenticated;
