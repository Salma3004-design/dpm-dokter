-- MODEL JADWAL BARU: sesi praktik mingguan + durasi per layanan (menggantikan slot).
-- Reservasi menyimpan tanggal + jam mulai/selesai sendiri. Pasien memilih jam mulai di dalam sesi,
-- jam selesai dihitung dari durasi (Periksa Umum 15 mnt via site_settings; treatment via treatments.durasi_menit).
-- Pengajuan boleh bertumpuk antarsesama "menunggu"; persetujuan ditolak bila bentrok dengan yang sudah disetujui.

alter table public.treatments
  add column if not exists durasi_menit int not null default 40 check (durasi_menit between 5 and 480);

create table public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  hari smallint not null check (hari between 0 and 6),            -- 0 = Minggu ... 6 = Sabtu
  nama text not null, jam_mulai time not null, jam_selesai time not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (jam_selesai > jam_mulai), unique (hari, jam_mulai)
);
create trigger trg_practice_sessions_updated before update on public.practice_sessions
  for each row execute function public.set_updated_at();

create table public.practice_closures (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null,
  sesi_id uuid references public.practice_sessions(id) on delete cascade,   -- null = seluruh hari
  alasan text, created_at timestamptz not null default now()
);
create unique index uq_closure_hari on public.practice_closures (tanggal) where sesi_id is null;
create unique index uq_closure_sesi on public.practice_closures (tanggal, sesi_id) where sesi_id is not null;
create index idx_closure_sesi on public.practice_closures (sesi_id);

alter table public.practice_sessions enable row level security;
alter table public.practice_closures enable row level security;
create policy ps_read      on public.practice_sessions for select to authenticated using (true);
create policy ps_admin_all on public.practice_sessions for all using (public.is_admin()) with check (public.is_admin());
create policy pc_read      on public.practice_closures for select to authenticated using (true);
create policy pc_admin_all on public.practice_closures for all using (public.is_admin()) with check (public.is_admin());

alter table public.reservations
  add column tanggal date, add column jam_mulai time, add column jam_selesai time, add column durasi_menit int,
  add column sesi_id uuid references public.practice_sessions(id) on delete set null;
update public.reservations r
   set tanggal = s.tanggal, jam_mulai = s.jam_mulai, jam_selesai = s.jam_selesai,
       durasi_menit = (extract(epoch from (s.jam_selesai - s.jam_mulai)) / 60)::int
  from public.schedules s where s.id = r.schedule_id;
alter table public.reservations
  alter column tanggal set not null, alter column jam_mulai set not null,
  alter column jam_selesai set not null, alter column durasi_menit set not null,
  add constraint chk_reservasi_jam check (jam_selesai > jam_mulai);
create index idx_reservations_tanggal on public.reservations (tanggal, status);
create index idx_reservations_sesi on public.reservations (sesi_id);

drop policy if exists sch_own_reservation_read on public.schedules;
alter table public.reservations drop column schedule_id;
drop function if exists public.get_available_schedules(date);
drop function if exists public.submit_reservation(reservation_type, uuid, text, text, text, text, uuid, uuid);
drop table public.schedules;

insert into public.practice_sessions (hari, nama, jam_mulai, jam_selesai)
select h, v.nama, v.mulai::time, v.selesai::time from generate_series(1, 5) h
cross join (values ('Sesi 1', '06:00', '07:00'), ('Sesi 2', '17:00', '20:30')) as v(nama, mulai, selesai);

insert into public.site_settings (key, value) values
  ('durasi_periksa_umum', '15'),
  ('jam_operasional', E'Senin–Jumat\nSesi 1: 06.00–07.00\nSesi 2: 17.00–20.30\nSabtu dan Minggu: tidak membuka reservasi online')
on conflict (key) do update set value = excluded.value;

insert into public.treatments (service_id, nama_treatment, deskripsi, durasi_menit)
select s.id, 'Akupunktur Medik', s.deskripsi, 30 from public.services s
where s.slug = 'acupuncture' and not exists (select 1 from public.treatments t where t.nama_treatment = 'Akupunktur Medik');

-- Fungsi: lihat database yang berjalan untuk isi lengkap
--   durasi_reservasi(jenis, treatment)      : durasi layanan (internal, tidak dibuka ke API)
--   get_jadwal_praktik(dari, sampai)        : sesi buka pada rentang tanggal (sudah dikurangi penutupan)
--   get_jam_terisi(dari, sampai)            : rentang jam yang sudah disetujui, tanpa data pasien
--   submit_reservation(jenis, tanggal, jam_mulai, keluhan, ...) : validasi sesi/durasi/jam lewat/30 hari/bentrok
--   process_reservation(id, aksi, alasan)   : kunci per tanggal; setujui ditolak bila bentrok dengan yang disetujui
