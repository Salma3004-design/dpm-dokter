-- DATA AWAL praktik (bersumber dari flyer praktik). Jalankan SETELAH 001 dan 002.
-- Aman dijalankan ulang untuk memperbarui informasi praktik dan menambah jadwal.

insert into public.services (nama_layanan, slug, deskripsi) values
  ('Periksa Umum', 'periksa-umum', 'Pemeriksaan fisik, lab sederhana (gula darah, asam urat, kolesterol), serta konseling masalah diet dan penuaan.'),
  ('Treatment Aesthetic', 'treatment-aesthetic', 'Analisa dan konsultasi masalah kulit, serta tindakan estetika medis oleh dokter umum dengan keahlian aesthetic medicine.'),
  ('Acupuncture', 'acupuncture', 'Akupunktur medik (tusuk jarum). Untuk kasus akupunktur tertentu, penanganan dilakukan bersama dokter spesialis saraf, dr. Agus Setiawan, Sp.N.')
on conflict (slug) do update set deskripsi = excluded.deskripsi;

-- Nama treatment di bawah hanya placeholder; ganti lewat dashboard Admin atau SQL.
insert into public.treatments (service_id, nama_treatment, deskripsi, manfaat, indikasi, prosedur, perhatian)
select s.id, t.nama, t.deskripsi, 'Contoh manfaat.', 'Contoh indikasi.', 'Contoh prosedur umum.',
       'Contoh hal yang perlu diperhatikan. Divalidasi dokter.'
from public.services s,
     (values ('Treatment Contoh A', 'Deskripsi contoh A.'),
             ('Treatment Contoh B', 'Deskripsi contoh B.')) as t(nama, deskripsi)
where s.slug = 'treatment-aesthetic'
  and not exists (select 1 from public.treatments x where x.nama_treatment = t.nama);

insert into public.site_settings (key, value) values
  ('nama_praktik',    'DPM dr. Trika Rahmawati'),
  ('nama_dokter',     'dr. Trika Rahmawati'),
  ('gelar',           'Dipl.CIBTAC, M.MRS, M.Biomed AAM'),
  ('tagline',         'Keep Your Healthy and Wellness With Me'),
  ('nomor_whatsapp',  '6281252830633'),
  ('nomor_tampil',    '0812-5283-0633'),
  ('alamat',          'Apotek Kimia Farma Bojonegoro, Jl. Diponegoro No. 77, Kepatihan, Bojonegoro'),
  ('jam_operasional', E'Senin–Jumat\nSesi 1: 06.00–07.00\nSesi 2: 17.00–20.30\nSabtu dan Minggu: tidak membuka reservasi online'),
  ('instagram_utama', 'drrahma.antiaging_99'),
  ('instagram_kedua', 'dr.rahma99')
on conflict (key) do update set value = excluded.value;

-- Sesi praktik Senin–Jumat: Sesi 1 06.00–07.00, Sesi 2 17.00–20.30. Pasien memilih jam mulai sendiri di dalam sesi.
insert into public.practice_sessions (hari, nama, jam_mulai, jam_selesai)
select h, v.nama, v.mulai::time, v.selesai::time from generate_series(1, 5) h
cross join (values ('Sesi 1', '06:00', '07:00'), ('Sesi 2', '17:00', '20:30')) as v(nama, mulai, selesai)
on conflict (hari, jam_mulai) do nothing;

-- Lama kunjungan: Periksa Umum 15 menit (pengaturan), Treatment Aesthetic 40 menit (default), Akupunktur 30 menit
insert into public.site_settings (key, value) values ('durasi_periksa_umum', '15') on conflict (key) do nothing;
insert into public.treatments (service_id, nama_treatment, deskripsi, durasi_menit)
select s.id, 'Akupunktur Medik', s.deskripsi, 30 from public.services s
where s.slug = 'acupuncture' and not exists (select 1 from public.treatments t where t.nama_treatment = 'Akupunktur Medik');
