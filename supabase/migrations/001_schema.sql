-- =====================================================================
-- DPM dr. Trika Rahmawati — Skema Database (PostgreSQL / Supabase)
-- Jalankan sekali di Supabase > SQL Editor.
-- Urutan: tipe enum → tabel → indeks → fungsi → trigger → RLS → RPC
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- 1. TIPE ENUM ----------
create type user_role          as enum ('admin', 'dokter', 'pasien');
create type reservation_type   as enum ('periksa_umum', 'treatment_aesthetic');
create type reservation_status as enum ('menunggu', 'disetujui', 'ditolak', 'selesai', 'dibatalkan');
create type schedule_status    as enum ('buka', 'tutup');
create type content_status     as enum ('draft', 'published');
create type follow_up_status   as enum ('belum_ditindaklanjuti', 'sudah_ditindaklanjuti');
create type gender             as enum ('laki_laki', 'perempuan');

-- ---------- 2. TABEL ----------

-- Akun. id sama dengan auth.users.id (password di-hash oleh Supabase Auth).
create table public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null unique,
  role        user_role not null default 'pasien',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.patient_profiles (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null unique references public.users(id) on delete cascade,
  tanggal_lahir  date,
  jenis_kelamin  gender,
  nomor_whatsapp text,
  alamat         text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.doctor_profiles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references public.users(id) on delete cascade,
  nama_dokter text not null,
  gelar       text,
  foto        text,
  deskripsi   text,
  pendidikan  text,
  sertifikasi text,
  pengalaman  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.services (
  id           uuid primary key default gen_random_uuid(),
  nama_layanan text not null,
  slug         text not null unique,
  deskripsi    text,
  gambar       text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.treatments (
  id             uuid primary key default gen_random_uuid(),
  service_id     uuid not null references public.services(id) on delete restrict,
  nama_treatment text not null,
  deskripsi      text,
  manfaat        text,
  indikasi       text,
  prosedur       text,
  perhatian      text,           -- hal yang perlu diperhatikan, risiko, kontraindikasi
  harga          numeric(12,2),  -- opsional
  gambar         text,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.schedules (
  id          uuid primary key default gen_random_uuid(),
  tanggal     date not null,
  jam_mulai   time not null,
  jam_selesai time not null,
  kapasitas   int  not null default 1 check (kapasitas > 0),
  status      schedule_status not null default 'buka',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (jam_selesai > jam_mulai),
  unique (tanggal, jam_mulai)
);

create sequence public.reservation_code_seq;

create table public.reservations (
  id                uuid primary key default gen_random_uuid(),
  kode_reservasi    text not null unique default (
    'RSV-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' ||
    lpad(nextval('public.reservation_code_seq')::text, 4, '0')
  ),
  patient_id        uuid not null references public.users(id) on delete restrict,
  jenis_pendaftaran reservation_type not null,
  treatment_id      uuid references public.treatments(id) on delete restrict,
  schedule_id       uuid not null references public.schedules(id) on delete restrict,
  keluhan           text not null,
  riwayat_penyakit  text,
  riwayat_alergi    text,
  riwayat_treatment text,
  status            reservation_status not null default 'menunggu',
  alasan_penolakan  text,
  processed_by      uuid references public.users(id),
  processed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- Dua formulir terpisah: treatment wajib hanya untuk Treatment Aesthetic (BR-03)
  constraint chk_treatment_sesuai_jenis check (
    (jenis_pendaftaran = 'treatment_aesthetic' and treatment_id is not null) or
    (jenis_pendaftaran = 'periksa_umum'        and treatment_id is null)
  ),
  -- Alasan wajib saat ditolak (BR-11)
  constraint chk_alasan_penolakan check (
    status <> 'ditolak' or (alasan_penolakan is not null and btrim(alasan_penolakan) <> '')
  )
);

create table public.notifications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.users(id) on delete cascade,
  reservation_id uuid references public.reservations(id) on delete set null,
  title          text not null,
  message        text not null,
  is_read        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.educations (
  id           uuid primary key default gen_random_uuid(),
  doctor_id    uuid not null references public.users(id) on delete restrict,
  judul        text not null,
  slug         text not null unique,
  kategori     text,
  gambar       text,
  isi_artikel  text not null,
  status       content_status not null default 'draft',
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.consultations (
  id         uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.users(id) on delete cascade,
  doctor_id  uuid not null references public.users(id) on delete cascade,
  subject    text not null,
  status     text not null default 'terbuka' check (status in ('terbuka', 'selesai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consultation_messages (
  id              uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  sender_id       uuid not null references public.users(id) on delete cascade,
  message         text not null check (btrim(message) <> ''),
  created_at      timestamptz not null default now()
);

-- Catatan tindak lanjut WhatsApp. BUKAN bukti pesan terkirim (BR-10).
create table public.whatsapp_logs (
  id               uuid primary key default gen_random_uuid(),
  reservation_id   uuid not null references public.reservations(id) on delete cascade,
  admin_id         uuid references public.users(id),
  message_type     text not null check (message_type in ('disetujui', 'ditolak')),
  message_content  text,
  follow_up_status follow_up_status not null default 'belum_ditindaklanjuti',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Tambahan di luar daftar tabel PRD: dibutuhkan modul "Informasi Website" Admin
-- (kontak, nomor WhatsApp, alamat, jam operasional, banner).
create table public.site_settings (
  key        text primary key,
  value      text,
  updated_at timestamptz not null default now()
);

-- ---------- 3. INDEKS ----------
create index idx_reservations_patient   on public.reservations (patient_id);
create index idx_reservations_schedule  on public.reservations (schedule_id, status);
create index idx_reservations_status    on public.reservations (jenis_pendaftaran, status);
-- Cegah pengajuan ganda: satu pasien tidak bisa punya 2 pengajuan aktif di slot yang sama
create unique index uq_reservation_aktif_per_slot
  on public.reservations (patient_id, schedule_id)
  where status in ('menunggu', 'disetujui');
create index idx_notifications_user     on public.notifications (user_id, is_read);
create index idx_treatments_service     on public.treatments (service_id);
create index idx_schedules_tanggal      on public.schedules (tanggal);
create index idx_educations_published   on public.educations (status, published_at desc);
create index idx_consult_messages       on public.consultation_messages (consultation_id, created_at);
-- Indeks untuk foreign key lain (performa join/cascade)
create index idx_reservations_treatment on public.reservations (treatment_id);
create index idx_reservations_processed on public.reservations (processed_by);
create index idx_notifications_rsv      on public.notifications (reservation_id);
create index idx_educations_doctor      on public.educations (doctor_id);
create index idx_consult_patient        on public.consultations (patient_id);
create index idx_consult_doctor         on public.consultations (doctor_id);
create index idx_consult_msg_sender     on public.consultation_messages (sender_id);
create index idx_wa_logs_reservation    on public.whatsapp_logs (reservation_id);
create index idx_wa_logs_admin          on public.whatsapp_logs (admin_id);

-- ---------- 4. FUNGSI BANTU ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['users','patient_profiles','doctor_profiles','services','treatments',
    'schedules','reservations','notifications','educations','consultations','whatsapp_logs','site_settings']
  loop
    execute format('create trigger trg_%s_updated before update on public.%s
                    for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- Cek role. SECURITY DEFINER agar tidak terjadi rekursi RLS pada tabel users.
create or replace function public.current_user_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from public.users where id = auth.uid() and is_active
$$;
create or replace function public.is_admin()  returns boolean language sql stable security definer set search_path = public
  as $$ select coalesce(public.current_user_role() = 'admin', false) $$;
create or replace function public.is_dokter() returns boolean language sql stable security definer set search_path = public
  as $$ select coalesce(public.current_user_role() = 'dokter', false) $$;

-- Akun baru dari registrasi publik SELALU pasien (BR-01). Metadata role diabaikan.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, name, email, role)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)),
          new.email, 'pasien');
  insert into public.patient_profiles (user_id, nomor_whatsapp)
  values (new.id, nullif(new.raw_user_meta_data->>'nomor_whatsapp', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cegah pengguna menaikkan role / mengaktifkan akun sendiri lewat API.
-- Service role & SQL Editor (auth.uid() null) tetap diizinkan.
create or replace function public.guard_user_privileged_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.id is distinct from old.id
       or new.role is distinct from old.role
       or new.is_active is distinct from old.is_active
       or new.email is distinct from old.email then
      raise exception 'Perubahan role, status aktif, atau email tidak diizinkan' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger trg_users_guard before update on public.users
  for each row execute function public.guard_user_privileged_columns();

-- ---------- 5. ROW LEVEL SECURITY ----------
alter table public.users                 enable row level security;
alter table public.patient_profiles      enable row level security;
alter table public.doctor_profiles       enable row level security;
alter table public.services              enable row level security;
alter table public.treatments            enable row level security;
alter table public.schedules             enable row level security;
alter table public.reservations          enable row level security;
alter table public.notifications         enable row level security;
alter table public.educations            enable row level security;
alter table public.consultations         enable row level security;
alter table public.consultation_messages enable row level security;
alter table public.whatsapp_logs         enable row level security;
alter table public.site_settings         enable row level security;

-- users
create policy users_self_read   on public.users for select using (id = (select auth.uid()));
create policy users_self_update on public.users for update using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy users_admin_all   on public.users for all using (public.is_admin()) with check (public.is_admin());
-- Dokter hanya melihat pasien yang reservasinya Disetujui/Selesai (BR-08) atau yang berkonsultasi dengannya
create policy users_dokter_read_approved on public.users for select using (
  public.is_dokter() and exists (
    select 1 from public.reservations r
    where r.patient_id = users.id and r.status in ('disetujui', 'selesai'))
);
create policy users_dokter_read_consult on public.users for select using (
  public.is_dokter() and exists (
    select 1 from public.consultations c
    where c.patient_id = users.id and c.doctor_id = (select auth.uid()))
);

-- patient_profiles
create policy pp_self_all  on public.patient_profiles for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy pp_admin_all on public.patient_profiles for all using (public.is_admin()) with check (public.is_admin());
create policy pp_dokter_read_approved on public.patient_profiles for select using (
  public.is_dokter() and exists (
    select 1 from public.reservations r
    where r.patient_id = patient_profiles.user_id and r.status in ('disetujui', 'selesai'))
);

-- doctor_profiles (publik bisa baca)
create policy dp_public_read  on public.doctor_profiles for select to anon, authenticated using (true);
create policy dp_self_update  on public.doctor_profiles for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy dp_admin_all    on public.doctor_profiles for all using (public.is_admin()) with check (public.is_admin());

-- services & treatments
create policy svc_public_read on public.services   for select to anon, authenticated using (is_active or public.is_admin());
create policy svc_admin_all   on public.services   for all using (public.is_admin()) with check (public.is_admin());
create policy trt_public_read on public.treatments for select to anon, authenticated using (is_active or public.is_admin());
create policy trt_admin_all   on public.treatments for all using (public.is_admin()) with check (public.is_admin());
create policy trt_dokter_update on public.treatments for update using (public.is_dokter()) with check (public.is_dokter());

-- schedules
create policy sch_read      on public.schedules for select to authenticated using (status = 'buka' or public.is_admin());
create policy sch_admin_all on public.schedules for all using (public.is_admin()) with check (public.is_admin());

-- reservations: pasien baca miliknya; admin semua; dokter hanya Disetujui/Selesai.
-- Tidak ada policy INSERT untuk pasien: pengajuan wajib lewat RPC submit_reservation.
create policy rsv_pasien_read  on public.reservations for select using (patient_id = (select auth.uid()));
create policy rsv_admin_all    on public.reservations for all using (public.is_admin()) with check (public.is_admin());
create policy rsv_dokter_read  on public.reservations for select using (
  public.is_dokter() and status in ('disetujui', 'selesai'));

-- notifications
create policy ntf_self_read   on public.notifications for select using (user_id = (select auth.uid()));
create policy ntf_self_update on public.notifications for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- educations
create policy edu_public_read   on public.educations for select to anon, authenticated using (status = 'published');
create policy edu_dokter_all    on public.educations for all using (public.is_dokter() and doctor_id = (select auth.uid()))
                                                          with check (public.is_dokter() and doctor_id = (select auth.uid()));
create policy edu_admin_read    on public.educations for select using (public.is_admin());

-- consultations
create policy con_member_read  on public.consultations for select using (patient_id = (select auth.uid()) or doctor_id = (select auth.uid()));
create policy con_pasien_ins   on public.consultations for insert with check (patient_id = (select auth.uid()) and public.current_user_role() = 'pasien');
create policy con_dokter_upd   on public.consultations for update using (doctor_id = (select auth.uid())) with check (doctor_id = (select auth.uid()));
create policy msg_member_read  on public.consultation_messages for select using (
  exists (select 1 from public.consultations c where c.id = consultation_id
          and (c.patient_id = (select auth.uid()) or c.doctor_id = (select auth.uid()))));
create policy msg_member_ins   on public.consultation_messages for insert with check (
  sender_id = (select auth.uid()) and exists (select 1 from public.consultations c where c.id = consultation_id
          and (c.patient_id = (select auth.uid()) or c.doctor_id = (select auth.uid()))));

-- whatsapp_logs & site_settings
create policy wa_admin_all     on public.whatsapp_logs for all using (public.is_admin()) with check (public.is_admin());
create policy set_public_read  on public.site_settings for select to anon, authenticated using (true);
create policy set_admin_all    on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- ---------- 6. RPC (LOGIKA TRANSAKSI) ----------
-- Slot terpakai = menunggu + disetujui + selesai. Ditolak/dibatalkan otomatis membebaskan slot (BR-12).

create or replace function public.get_available_schedules(p_from date default null)
returns table (id uuid, tanggal date, jam_mulai time, jam_selesai time, kapasitas int, terpakai int, sisa int)
language sql stable security definer set search_path = public as $$
  select s.id, s.tanggal, s.jam_mulai, s.jam_selesai, s.kapasitas,
         u.terpakai::int, greatest(s.kapasitas - u.terpakai, 0)::int
  from public.schedules s
  cross join lateral (
    select count(*) as terpakai from public.reservations r
    where r.schedule_id = s.id and r.status in ('menunggu', 'disetujui', 'selesai')) u
  where s.status = 'buka'
    and s.tanggal >= coalesce(p_from, (now() at time zone 'Asia/Jakarta')::date)
    and auth.uid() is not null
  order by s.tanggal, s.jam_mulai
$$;

create or replace function public.submit_reservation(
  p_jenis             reservation_type,
  p_schedule_id       uuid,
  p_keluhan           text,
  p_riwayat_penyakit  text default null,
  p_riwayat_alergi    text default null,
  p_riwayat_treatment text default null,
  p_treatment_id      uuid default null,
  p_patient_id        uuid default null   -- hanya boleh diisi Admin (pendaftaran manual, BR-14)
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_patient uuid;
  v_sched   public.schedules;
  v_used    int;
  v_id      uuid;
begin
  if v_uid is null then raise exception 'Anda harus login' using errcode = '28000'; end if;

  if p_patient_id is not null then
    if not public.is_admin() then raise exception 'Hanya Admin yang dapat mendaftarkan pasien' using errcode = '42501'; end if;
    v_patient := p_patient_id;
  else
    if public.current_user_role() is distinct from 'pasien' then
      raise exception 'Hanya pasien yang dapat mengajukan reservasi' using errcode = '42501';
    end if;
    v_patient := v_uid;
  end if;

  if not exists (select 1 from public.users where id = v_patient and role = 'pasien' and is_active) then
    raise exception 'Akun pasien tidak valid atau tidak aktif';
  end if;
  if btrim(coalesce(p_keluhan, '')) = '' then raise exception 'Keluhan wajib diisi'; end if;

  if p_jenis = 'treatment_aesthetic' then
    if p_treatment_id is null or not exists (select 1 from public.treatments where id = p_treatment_id and is_active) then
      raise exception 'Treatment tidak valid atau tidak aktif';
    end if;
  elsif p_treatment_id is not null then
    raise exception 'Periksa Umum tidak memakai treatment';
  end if;

  -- Kunci baris jadwal agar dua pengajuan bersamaan tidak melebihi kapasitas
  select * into v_sched from public.schedules where id = p_schedule_id for update;
  if not found or v_sched.status <> 'buka'
     or v_sched.tanggal < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Jadwal tidak tersedia';
  end if;

  select count(*) into v_used from public.reservations
   where schedule_id = p_schedule_id and status in ('menunggu', 'disetujui', 'selesai');
  if v_used >= v_sched.kapasitas then raise exception 'Slot jadwal sudah penuh'; end if;

  insert into public.reservations
    (patient_id, jenis_pendaftaran, treatment_id, schedule_id, keluhan,
     riwayat_penyakit, riwayat_alergi, riwayat_treatment)
  values
    (v_patient, p_jenis, p_treatment_id, p_schedule_id, btrim(p_keluhan),
     p_riwayat_penyakit, p_riwayat_alergi, p_riwayat_treatment)
  returning id into v_id;

  return v_id;
end $$;

create or replace function public.process_reservation(
  p_id     uuid,
  p_aksi   text,              -- 'setujui' | 'tolak'
  p_alasan text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_rsv    public.reservations;
  v_sched  public.schedules;
  v_used   int;
  v_status reservation_status;
begin
  if not public.is_admin() then raise exception 'Hanya Admin yang dapat memproses reservasi' using errcode = '42501'; end if;
  if p_aksi not in ('setujui', 'tolak') then raise exception 'Aksi tidak dikenal'; end if;
  if p_aksi = 'tolak' and btrim(coalesce(p_alasan, '')) = '' then
    raise exception 'Alasan penolakan wajib diisi';
  end if;

  -- Urutan kunci: jadwal dulu, baru reservasi (konsisten dengan submit_reservation)
  select * into v_rsv from public.reservations where id = p_id;
  if not found then raise exception 'Reservasi tidak ditemukan'; end if;
  select * into v_sched from public.schedules where id = v_rsv.schedule_id for update;
  select * into v_rsv   from public.reservations where id = p_id for update;

  if v_rsv.status <> 'menunggu' then raise exception 'Hanya pengajuan berstatus Menunggu yang dapat diproses'; end if;

  if p_aksi = 'setujui' then
    select count(*) into v_used from public.reservations
     where schedule_id = v_rsv.schedule_id and status in ('menunggu', 'disetujui', 'selesai');
    if v_used > v_sched.kapasitas then raise exception 'Persetujuan melebihi kapasitas slot'; end if;
    v_status := 'disetujui';
    update public.reservations
       set status = v_status, processed_by = auth.uid(), processed_at = now()
     where id = p_id;
    insert into public.notifications (user_id, reservation_id, title, message)
    values (v_rsv.patient_id, p_id, 'Reservasi Disetujui',
            'Pengajuan ' || v_rsv.kode_reservasi || ' telah disetujui. Silakan periksa detail jadwal Anda.');
  else
    v_status := 'ditolak';
    update public.reservations
       set status = v_status, alasan_penolakan = btrim(p_alasan),
           processed_by = auth.uid(), processed_at = now()
     where id = p_id;
    insert into public.notifications (user_id, reservation_id, title, message)
    values (v_rsv.patient_id, p_id, 'Reservasi Ditolak',
            'Pengajuan ' || v_rsv.kode_reservasi || ' belum dapat disetujui. Alasan: ' || btrim(p_alasan) ||
            '. Silakan hubungi praktik untuk penjadwalan ulang.');
  end if;

  insert into public.whatsapp_logs (reservation_id, admin_id, message_type)
  values (p_id, auth.uid(), case when p_aksi = 'setujui' then 'disetujui' else 'ditolak' end);
end $$;

-- Ringkasan jumlah untuk dashboard. Dokter hanya mendapat ANGKA, bukan detail pasien (BR-09).
create or replace function public.reservation_counts()
returns table (jenis reservation_type, status reservation_status, total bigint)
language sql stable security definer set search_path = public as $$
  select r.jenis_pendaftaran, r.status, count(*)
  from public.reservations r
  where public.current_user_role() in ('admin', 'dokter')
  group by r.jenis_pendaftaran, r.status
$$;

-- Hanya pengguna login yang boleh memanggil RPC
revoke all on function public.get_available_schedules(date)  from public, anon;
revoke all on function public.submit_reservation(reservation_type, uuid, text, text, text, text, uuid, uuid) from public, anon;
revoke all on function public.process_reservation(uuid, text, text) from public, anon;
revoke all on function public.reservation_counts() from public, anon;
grant execute on function public.get_available_schedules(date)  to authenticated;
grant execute on function public.submit_reservation(reservation_type, uuid, text, text, text, text, uuid, uuid) to authenticated;
grant execute on function public.process_reservation(uuid, text, text) to authenticated;
grant execute on function public.reservation_counts() to authenticated;

-- Fungsi pembantu/trigger tidak untuk dipanggil lewat API
revoke all on function public.current_user_role() from public, anon;
revoke all on function public.is_admin()  from public, anon;
revoke all on function public.is_dokter() from public, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.guard_user_privileged_columns() from public, anon, authenticated;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin()  to authenticated;
grant execute on function public.is_dokter() to authenticated;
