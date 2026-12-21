-- =====================================================================
-- UJI ATURAN BISNIS (BR-01 s/d BR-14) + kebutuhan nonfungsional PRD
-- Model jadwal: sesi praktik + jam dipilih pasien + durasi per layanan.
-- Cara pakai: tempel seluruh isi file ini di Supabase > SQL Editor > Run.
-- Skrip membuat data uji sementara, menjalankan pemeriksaan sebagai peran
-- sungguhan (pengunjung, pasien, dokter, admin), lalu MEMBATALKAN semuanya.
-- Hasilnya muncul sebagai pesan error "HASIL UJI". ✓ = lulus, ✗ = gagal.
-- Prasyarat: ada >= 1 admin dan 1 dokter aktif, sesi praktik Senin-Jumat
-- (Sesi 1 06:00-07:00, Sesi 2 17:00-20:30), durasi Periksa Umum 15 menit,
-- treatment 40 menit dan treatment 30 menit (Akupunktur Medik).
-- =====================================================================
do $$
declare
  res text := ''; n int; vb boolean; vat timestamptz; msg text; jm time;
  v_admin uuid; v_dokter uuid;
  p1 uuid := gen_random_uuid(); p2 uuid := gen_random_uuid(); p3 uuid := gen_random_uuid();
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  d1 date; d2 date; d_sab date; trt uuid; trt_acu uuid; trt_off uuid;
  r1 uuid; r2 uuid; r_acu uuid; r_p2b uuid; r_manual uuid; r_baru uuid; k1 uuid;
begin
  select id into v_admin  from public.users where role = 'admin'  and is_active limit 1;
  select id into v_dokter from public.users where role = 'dokter' and is_active limit 1;
  if v_admin is null or v_dokter is null then raise exception 'Butuh minimal 1 admin dan 1 dokter aktif'; end if;

  -- ===== PERSIAPAN =====
  insert into auth.users (id, email, raw_user_meta_data, aud, role) values
    (p1, 'uji.p1@contoh.test', '{"name":"Pasien Satu","nomor_whatsapp":"6281200000001","role":"admin"}', 'authenticated', 'authenticated'),
    (p2, 'uji.p2@contoh.test', '{"name":"Pasien Dua","nomor_whatsapp":"6281200000002"}', 'authenticated', 'authenticated'),
    (p3, 'uji.p3@contoh.test', '{"name":"Pasien Tiga"}', 'authenticated', 'authenticated');
  select min(d::date) into d1 from generate_series((v_today + 1)::timestamp, (v_today + 14)::timestamp, interval '1 day') d where extract(dow from d) between 1 and 5;
  select min(d::date) into d2 from generate_series((d1 + 1)::timestamp, (d1 + 14)::timestamp, interval '1 day') d where extract(dow from d) between 1 and 5;
  select min(d::date) into d_sab from generate_series((v_today + 1)::timestamp, (v_today + 14)::timestamp, interval '1 day') d where extract(dow from d) = 6;
  select id into trt     from public.treatments where is_active and durasi_menit = 40 limit 1;
  select id into trt_acu from public.treatments where is_active and durasi_menit = 30 limit 1;
  insert into public.treatments (service_id, nama_treatment, is_active) select id, 'Uji nonaktif', false from public.services limit 1 returning id into trt_off;
  insert into public.practice_closures (tanggal, alasan) values (d2, 'uji libur');
  insert into public.practice_sessions (hari, nama, jam_mulai, jam_selesai) values (extract(dow from v_today)::int, 'Uji', '00:00', '00:30') on conflict do nothing;

  select count(*) into n from public.users where id = p1 and role = 'pasien';
  res := res || case when n = 1 then '✓' else '✗' end || E' BR-01 registrasi publik selalu pasien (metadata role=admin diabaikan)\n';

  -- ===== PENGUNJUNG =====
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select count(*) into n from public.services;
  res := res || case when n > 0 then '✓' else '✗' end || E' FR-26 pengunjung melihat layanan tanpa login\n';
  select count(*) into n from public.doctor_profiles;
  res := res || case when n > 0 then '✓' else '✗' end || E' FR-26 pengunjung melihat profil dokter\n';
  select count(*) into n from public.treatments where id = trt_off;
  res := res || case when n = 0 then '✓' else '✗' end || E' pengunjung tidak melihat treatment nonaktif\n';
  n := 0;
  select count(*) into n from public.reservations;               vb := n = 0;
  select count(*) into n from public.patient_profiles;           vb := vb and n = 0;
  select count(*) into n from public.users;                      vb := vb and n = 0;
  select count(*) into n from public.notifications;              vb := vb and n = 0;
  select count(*) into n from public.consultations;              vb := vb and n = 0;
  select count(*) into n from public.consultation_messages;      vb := vb and n = 0;
  select count(*) into n from public.whatsapp_logs;              vb := vb and n = 0;
  select count(*) into n from public.practice_sessions;          vb := vb and n = 0;
  res := res || case when vb then '✓' else '✗' end || E' Privasi: pengunjung tidak bisa membaca data pasien, reservasi, konsultasi, notifikasi, log WA, jadwal internal\n';
  begin perform public.submit_reservation('periksa_umum', d1, '06:00', 'x'); res := res || E'✗ BR-04 pengunjung mengajukan reservasi\n';
  exception when others then res := res || E'✓ BR-04 pasien harus login sebelum mengajukan (pengunjung ditolak)\n'; end;
  reset role;

  -- ===== PASIEN 1 =====
  perform set_config('request.jwt.claims', json_build_object('sub', p1, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r1 := public.submit_reservation('periksa_umum', d1, '06:00', 'Batuk');
  res := res || E'✓ FR Periksa Umum: pasien memilih tanggal dan jam sendiri\n';
  begin perform public.submit_reservation('periksa_umum', d1, '06:30', 'x', p_treatment_id => trt);
    res := res || E'✗ BR-03 Periksa Umum menerima treatment\n';
  exception when others then res := res || E'✓ BR-03 Periksa Umum tidak boleh memuat treatment\n'; end;
  begin perform public.submit_reservation('treatment_aesthetic', d1, '06:30', 'x');
    res := res || E'✗ BR-03 Treatment Aesthetic tanpa treatment\n';
  exception when others then res := res || E'✓ BR-03 Treatment Aesthetic wajib memilih treatment\n'; end;
  begin perform public.submit_reservation('treatment_aesthetic', d1, '06:00', 'x', p_treatment_id => trt_off);
    res := res || E'✗ treatment nonaktif bisa dipesan\n';
  exception when others then res := res || E'✓ treatment nonaktif tidak bisa dipesan\n'; end;
  begin perform public.submit_reservation('periksa_umum', d1, '08:00', 'x'); res := res || E'✗ BR-05 jam di luar sesi diterima\n';
  exception when others then res := res || E'✓ BR-05 jam di luar sesi praktik ditolak\n'; end;
  begin perform public.submit_reservation('treatment_aesthetic', d1, '06:30', 'x', p_treatment_id => trt);
    res := res || E'✗ BR-05 kunjungan melewati batas sesi diterima\n';
  exception when others then res := res || E'✓ BR-05 kunjungan 40 menit yang melewati akhir sesi (06.30–07.10) ditolak\n'; end;
  begin perform public.submit_reservation('periksa_umum', d1, '06:07', 'x'); res := res || E'✗ jam bukan kelipatan 5 menit diterima\n';
  exception when others then res := res || E'✓ jam mulai harus kelipatan 5 menit\n'; end;
  begin perform public.submit_reservation('periksa_umum', d_sab, '06:00', 'x'); res := res || E'✗ BR-05 hari Sabtu diterima\n';
  exception when others then res := res || E'✓ BR-05 hari tanpa sesi (Sabtu) ditolak\n'; end;
  begin perform public.submit_reservation('periksa_umum', d2, '06:00', 'x'); res := res || E'✗ BR-05 tanggal yang ditutup diterima\n';
  exception when others then res := res || E'✓ BR-05 tanggal yang ditutup admin tidak bisa dipesan\n'; end;
  begin perform public.submit_reservation('periksa_umum', v_today + 45, '06:00', 'x'); res := res || E'✗ BR-05 lebih dari 30 hari diterima\n';
  exception when others then res := res || E'✓ BR-05 reservasi lebih dari 30 hari ke depan ditolak\n'; end;
  begin perform public.submit_reservation('periksa_umum', v_today, '00:05', 'x'); res := res || E'✗ BR-05 jam yang sudah lewat diterima\n';
  exception when others then res := res || E'✓ BR-05 jam yang sudah lewat tidak bisa dipesan pasien\n'; end;
  begin perform public.submit_reservation('periksa_umum', d1, '06:10', 'x'); res := res || E'✗ pengajuan tumpang tindih milik sendiri\n';
  exception when others then res := res || E'✓ pasien tidak bisa punya dua pengajuan aktif pada jam yang bertumpuk\n'; end;
  begin perform public.submit_reservation('periksa_umum', d1, '06:30', '   '); res := res || E'✗ keluhan kosong diterima\n';
  exception when others then res := res || E'✓ validasi server: keluhan wajib diisi\n'; end;
  r_acu := public.submit_reservation('treatment_aesthetic', d1, '17:00', 'Nyeri leher', p_treatment_id => trt_acu);
  res := res || E'✓ FR Acupuncture dipesan lewat formulir Treatment\n';
  begin update public.users set role = 'admin' where id = p1; res := res || E'✗ BR-02 pasien menaikkan role sendiri\n';
  exception when others then res := res || E'✓ BR-02 pasien tidak bisa menaikkan role sendiri\n'; end;
  select count(*) into n from public.users;
  res := res || case when n = 1 then '✓' else '✗' end || E' BR-02/Privasi pasien hanya melihat akunnya sendiri\n';
  begin perform public.process_reservation(r1, 'setujui'); res := res || E'✗ BR-06 pasien menyetujui reservasi\n';
  exception when others then res := res || E'✓ BR-06 pasien tidak bisa menyetujui reservasi\n'; end;
  begin insert into public.practice_sessions (hari, nama, jam_mulai, jam_selesai) values (1, 'X', '10:00', '11:00'); res := res || E'✗ BR-02 pasien mengubah jadwal praktik\n';
  exception when others then res := res || E'✓ BR-02 pasien tidak bisa mengelola jadwal praktik\n'; end;
  begin insert into public.reservations (patient_id, jenis_pendaftaran, tanggal, jam_mulai, jam_selesai, durasi_menit, keluhan) values (p1, 'periksa_umum', d1, '06:40', '06:55', 15, 'x'); res := res || E'✗ pasien insert langsung ke tabel reservasi\n';
  exception when others then res := res || E'✓ pasien tidak bisa melewati aturan dengan insert langsung\n'; end;
  begin perform public.submit_reservation('periksa_umum', d1, '06:40', 'x', p_patient_id => p2); res := res || E'✗ BR-14 pasien mendaftarkan orang lain\n';
  exception when others then res := res || E'✓ BR-14 hanya admin yang boleh mendaftarkan pasien lain\n'; end;
  select count(*) into n from public.get_jadwal_praktik(d1, d1);
  res := res || case when n = 2 then '✓' else '✗' end || E' pasien melihat 2 sesi pada hari praktik\n';
  select count(*) into n from public.get_jadwal_praktik(d2, d2);
  res := res || case when n = 0 then '✓' else '✗' end || E' sesi pada tanggal yang ditutup tidak tampil\n';
  select count(*) into n from public.get_jadwal_praktik(d_sab, d_sab);
  res := res || case when n = 0 then '✓' else '✗' end || E' tidak ada sesi pada hari Sabtu\n';
  reset role;

  -- ===== PASIEN 2 =====
  perform set_config('request.jwt.claims', json_build_object('sub', p2, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r2 := public.submit_reservation('treatment_aesthetic', d1, '06:10', 'Kulit kusam', p_treatment_id => trt);
  res := res || E'✓ BR-05 sesama pengajuan yang menunggu boleh bertumpuk (admin yang memutuskan)\n';
  select count(*) into n from public.reservations;
  res := res || case when n = 1 then '✓' else '✗' end || E' Privasi: pasien hanya melihat reservasinya sendiri\n';
  reset role;

  -- ===== DOKTER (belum ada yang disetujui) =====
  perform set_config('request.jwt.claims', json_build_object('sub', v_dokter, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.reservations where id in (r1, r2, r_acu);
  res := res || case when n = 0 then '✓' else '✗' end || E' BR-08/11.4 dokter tidak melihat detail reservasi yang masih Menunggu\n';
  select coalesce(sum(total), 0) into n from public.reservation_counts() where status = 'menunggu';
  res := res || case when n >= 3 then '✓' else '✗' end || E' BR-09 dokter tetap mendapat JUMLAH pengajuan (' || n || E')\n';
  begin perform public.process_reservation(r1, 'setujui'); res := res || E'✗ BR-06 dokter menyetujui reservasi\n';
  exception when others then res := res || E'✓ BR-06 dokter tidak bisa menyetujui/menolak\n'; end;
  begin perform public.submit_reservation('periksa_umum', d1, '06:40', 'x'); res := res || E'✗ dokter mengajukan reservasi\n';
  exception when others then res := res || E'✓ BR-02 dokter tidak bisa mengajukan reservasi pasien\n'; end;
  reset role;

  -- ===== ADMIN =====
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.reservations where id in (r1, r2, r_acu);
  res := res || case when n = 3 then '✓' else '✗' end || E' FR admin melihat seluruh pengajuan reservasi\n';
  select jam_selesai into jm from public.reservations where id = r1;
  res := res || case when jm = '06:15' then '✓' else '✗' end || E' durasi Periksa Umum = 15 menit (06.00 → ' || jm || E')\n';
  select jam_selesai into jm from public.reservations where id = r2;
  res := res || case when jm = '06:50' then '✓' else '✗' end || E' durasi Treatment Aesthetic = 40 menit (06.10 → ' || jm || E')\n';
  select jam_selesai into jm from public.reservations where id = r_acu;
  res := res || case when jm = '17:30' then '✓' else '✗' end || E' durasi Acupuncture = 30 menit (17.00 → ' || jm || E')\n';
  begin perform public.process_reservation(r2, 'tolak', '   '); res := res || E'✗ BR-11 tolak tanpa alasan\n';
  exception when others then res := res || E'✓ BR-11 penolakan tanpa alasan ditolak\n'; end;
  begin update public.reservations set status = 'ditolak' where id = r2; res := res || E'✗ BR-11 status Ditolak tanpa alasan lewat update langsung\n';
  exception when others then res := res || E'✓ BR-11 database menolak status Ditolak tanpa alasan (constraint)\n'; end;
  perform public.process_reservation(r1, 'setujui');
  res := res || E'✓ BR-06 admin menyetujui reservasi\n';
  begin perform public.process_reservation(r2, 'setujui'); res := res || E'✗ BR-05/12 persetujuan yang bentrok diterima\n';
  exception when others then res := res || E'✓ BR-05/12 sistem menolak persetujuan yang bentrok dengan reservasi yang sudah disetujui\n'; end;
  perform public.process_reservation(r2, 'tolak', 'Jam sudah terisi, silakan pilih jam lain');
  res := res || E'✓ BR-06/11 admin menolak dengan alasan\n';
  select count(*) into n from public.whatsapp_logs where reservation_id in (r1, r2) and follow_up_status = 'belum_ditindaklanjuti';
  res := res || case when n = 2 then '✓' else '✗' end || E' BR-10 catatan tindak lanjut WhatsApp dibuat untuk setuju dan tolak\n';
  begin perform public.process_reservation(r1, 'tolak', 'ulang'); res := res || E'✗ reservasi final diproses ulang\n';
  exception when others then res := res || E'✓ reservasi yang sudah final tidak bisa diproses ulang\n'; end;
  begin perform public.submit_reservation('periksa_umum', d1, '06:05', 'x', p_patient_id => p3); res := res || E'✗ BR-05 admin menimpa jam yang sudah disetujui\n';
  exception when others then res := res || E'✓ BR-05 jam yang sudah disetujui juga tidak bisa ditimpa pendaftaran manual\n'; end;
  r_manual := public.submit_reservation('periksa_umum', v_today, '00:05', 'Datang langsung', p_patient_id => p3);
  res := res || E'✓ BR-14 admin mendaftarkan pasien secara manual (walk-in pada sesi berjalan)\n';
  update public.treatments set manfaat = 'Diubah admin' where id = trt;
  select validated_at into vat from public.treatments where id = trt;
  res := res || case when vat is null then '✓' else '✗' end || E' BR-13 admin mengubah isi medis → validasi dokter dicabut\n';
  reset role;

  -- ===== PASIEN 2: jam yang sudah disetujui, jam bersebelahan, dan jam yang dibebaskan =====
  perform set_config('request.jwt.claims', json_build_object('sub', p2, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.get_jam_terisi(d1, d1);
  res := res || case when n >= 1 then '✓' else '✗' end || E' pasien dapat melihat rentang jam yang sudah terisi (tanpa data orang)\n';
  begin perform public.submit_reservation('treatment_aesthetic', d1, '06:10', 'x', p_treatment_id => trt);
    res := res || E'✗ BR-05 jam yang sudah disetujui bisa dipesan\n';
  exception when others then res := res || E'✓ BR-05 jam yang sudah disetujui tidak bisa dipesan pasien lain\n'; end;
  r_p2b := public.submit_reservation('treatment_aesthetic', d1, '06:15', 'Kulit kusam', p_treatment_id => trt);
  res := res || E'✓ jam yang bersebelahan (mulai tepat saat reservasi lain selesai, 06.15) diperbolehkan\n';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.reservations set status = 'dibatalkan' where id = r1;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', p3, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r_baru := public.submit_reservation('periksa_umum', d1, '06:00', 'Kontrol');
  res := res || E'✓ BR-12 jam yang dibatalkan/ditolak tersedia kembali untuk pasien lain\n';
  reset role;

  -- ===== PASIEN 1: notifikasi =====
  perform set_config('request.jwt.claims', json_build_object('sub', p1, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.notifications where message like '%disetujui untuk tanggal%';
  res := res || case when n = 1 then '✓' else '✗' end || E' BR-07 notifikasi persetujuan memuat tanggal dan jam\n';
  select count(*) into n from public.notifications where user_id <> p1;
  res := res || case when n = 0 then '✓' else '✗' end || E' Privasi: pasien tidak melihat notifikasi orang lain\n';
  select count(*) into n from public.whatsapp_logs;
  res := res || case when n = 0 then '✓' else '✗' end || E' pasien tidak bisa membaca log WhatsApp admin\n';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', p2, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.notifications where message ilike '%Jam sudah terisi%';
  res := res || case when n = 1 then '✓' else '✗' end || E' BR-07 notifikasi penolakan memuat alasan\n';
  reset role;

  -- ===== DOKTER (setelah r1 disetujui lalu dibatalkan; r_acu masih menunggu) =====
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.process_reservation(r_acu, 'setujui');
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', v_dokter, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.reservations where id in (r1, r2, r_acu, r_p2b, r_manual, r_baru);
  res := res || case when n = 1 then '✓' else '✗' end || E' BR-08 dokter hanya melihat reservasi yang Disetujui (' || n || E')\n';
  select count(*) into n from public.users where id in (p1, p2, p3);
  res := res || case when n = 1 then '✓' else '✗' end || E' BR-08/11.4 dokter hanya melihat pasien yang disetujui\n';
  update public.treatments set perhatian = 'Diperiksa dokter' where id = trt;
  select validated_at into vat from public.treatments where id = trt;
  res := res || case when vat is not null then '✓' else '✗' end || E' BR-13 dokter memvalidasi informasi medis treatment\n';
  insert into public.educations (author_id, penulis_nama, judul, slug, status, published_at) values (v_dokter, 'Dokter', 'Uji edukasi', 'uji-edukasi-x', 'published', now());
  res := res || E'✓ FR dokter dapat membuat edukasi\n';
  reset role;

  -- ===== KONSULTASI =====
  perform set_config('request.jwt.claims', json_build_object('sub', p2, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.consultations (patient_id, doctor_id, subject) values (p2, v_dokter, 'Tanya') returning id into k1;
  insert into public.consultation_messages (consultation_id, sender_id, message) values (k1, p2, 'Halo');
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', p1, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.consultation_messages;
  res := res || case when n = 0 then '✓' else '✗' end || E' Privasi: pasien lain tidak membaca konsultasi orang\n';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', v_dokter, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.consultations set status = 'selesai' where id = k1;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', p2, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin insert into public.consultation_messages (consultation_id, sender_id, message) values (k1, p2, 'lagi'); res := res || E'✗ pesan ke konsultasi tertutup\n';
  exception when others then res := res || E'✓ konsultasi yang sudah ditutup tidak menerima pesan baru\n'; end;
  reset role;

  -- ===== KEBUTUHAN NONFUNGSIONAL =====
  select count(*) into n from pg_tables where schemaname = 'public' and not rowsecurity;
  res := res || case when n = 0 then '✓' else '✗' end || E' Keamanan: RLS aktif di semua tabel (tanpa RLS: ' || n || E')\n';
  select count(*) into n from auth.users where id = v_admin and encrypted_password like '$2%';
  res := res || case when n = 1 then '✓' else '✗' end || E' Keamanan: kata sandi tersimpan sebagai hash bcrypt\n';
  select count(*) into n from storage.buckets where id = 'media' and file_size_limit <= 5242880
    and allowed_mime_types @> array['image/jpeg', 'image/png', 'image/webp'] and not (allowed_mime_types && array['image/svg+xml', 'text/html']);
  res := res || case when n = 1 then '✓' else '✗' end || E' Keamanan: unggahan dibatasi tipe (JPEG/PNG/WebP) dan ukuran (maks 5 MB)\n';

  msg := 'LULUS: ' || (length(res) - length(replace(res, '✓', ''))) || '   GAGAL: ' || (length(res) - length(replace(res, '✗', '')));
  raise exception E'HASIL UJI (semua data uji di-rollback)\n%\n%', msg, res;
end $$;
