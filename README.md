# Sistem Praktik Mandiri dr. Trika Rahmawati

Next.js (App Router) + TypeScript + Tailwind + Supabase (PostgreSQL, Auth, Storage).
Logika bisnis memakai OOP di lapisan `domain/`, `repositories/`, dan `services/` (ditandai komentar `[OOP]`).

## Status database

Project Supabase `dpm-dr-tri-karahmawati` (ref `olkeluwasnfxiciieraa`, region Singapura) **sudah dibuat**.
`001_schema.sql`, `002_fix_helper_execute_for_anon.sql`, dan `seed.sql` **sudah dijalankan** dan diuji.
Langkah 1 dan 2 di bawah hanya perlu dilakukan jika kamu membuat project baru.

## Revisi jadwal dan profil (setelah Tahap 7)

- **Jadwal berbasis sesi**: tidak ada lagi slot. Praktik Senin–Jumat dengan Sesi 1 (06.00–07.00) dan Sesi 2 (17.00–20.30);
  admin mengatur sesi dan menutup tanggal di menu **Jadwal Praktik**. Pasien memilih tanggal dan jam mulai sendiri.
- **Lama kunjungan**: Periksa Umum 15 menit (pengaturan di Informasi Website), Treatment Aesthetic 40 menit, Acupuncture 30 menit
  (diatur per treatment). Acupuncture dipesan lewat formulir Treatment ("Akupunktur Medik").
- **Bentrok**: sesama pengajuan "menunggu" boleh bertumpuk; persetujuan ditolak bila bentrok dengan yang sudah disetujui.
- **Profil dokter** berisi teks lengkap dan gambar CV; **foto hero** beranda diganti; **palet** mengikuti EMCO 46 (#B6D6A7).
- Migrasi `009_sesi_praktik_dan_durasi` dan `010_kompetensi_dokter` sudah dijalankan di project.
  Skrip uji otomatis kini 66 pemeriksaan.

## Status Tahap 7 (integrasi dan pengujian)

- `supabase/tests/uji_aturan_bisnis.sql`: 53 pemeriksaan otomatis (BR-01 s/d BR-14, privasi, keamanan dasar).
- `docs/PENGUJIAN.md`: daftar uji manual per role, responsivitas, performa, dan pemetaan ke kriteria keberhasilan PRD.
- `docs/DEPLOY_VERCEL.md`: langkah deploy, variabel lingkungan, pengaturan Supabase Auth, perawatan.
- Thumbnail foto edukasi (kartu memuat gambar kecil; halaman detail memuat foto penuh). Migrasi `008`.
- Header keamanan, endpoint `/api/health` + ping harian (agar Supabase gratis tidak ter-pause), `robots.txt`, `sitemap.xml`,
  query publik yang lebih ringan, dan halaman error dashboard.

## Status Tahap 6 (dashboard Pasien)

Selesai: ringkasan, profil, dua formulir reservasi terpisah (Periksa Umum dan Treatment Aesthetic), riwayat + pembatalan,
notifikasi (dengan lencana belum dibaca), dan konsultasi dengan dokter. Setelah login, pasien diarahkan ke beranda;
dashboard dibuka lewat tombol "Dashboard" di header.

Alur "Buat janji": tombol di website → `/reservasi` → formulir. Jika belum login, pengunjung diarahkan masuk/daftar lalu
dikembalikan ke formulir yang dipilih. Pasien wajib punya nomor WhatsApp di profil sebelum mengajukan.

Aturan baru di database: slot hari ini yang jam mulainya sudah lewat tidak bisa dipesan pasien (admin tetap bisa, untuk
walk-in); pasien hanya bisa membatalkan reservasinya sendiri yang Menunggu/Disetujui.
Migrasi `006_pasien_batal_dan_slot_lewat` dan `007_baca_jadwal_treatment_milik_reservasi` sudah dijalankan di project.

## Edukasi berbasis foto (revisi setelah Tahap 5)

Edukasi = judul + foto (minimal 1, maksimal 20) + isi/caption opsional. Tiap foto boleh diberi caption.
Tidak ada kategori. Foto diperkecil otomatis di browser (sisi terpanjang 1800px) lalu diunggah ke bucket `media`.
Di website, foto ditampilkan utuh (tidak dipotong) agar teks pada infografis tetap terbaca.
Migrasi `005_edukasi_foto_utama_tanpa_kategori` sudah dijalankan di project.

## Status Tahap 5 (dashboard Dokter)

Selesai: ringkasan (angka saja untuk pengajuan yang menunggu, BR-09), pasien yang sudah disetujui (daftar + detail),
konsultasi (balas, tutup, pesan baru muncul otomatis tiap 15 detik), informasi treatment (validasi dokter),
edukasi (hak akses sama dengan Admin), dan profil dokter.

Validasi treatment: dokter menyimpan informasi medis → otomatis bertanda "divalidasi dokter" di website.
Jika Admin mengubah manfaat/indikasi/prosedur/perhatian, validasi dicabut sampai dokter memeriksanya lagi.
Migrasi `004_validasi_treatment_dan_konsultasi` sudah dijalankan di project.
Pasien memulai konsultasi dari dashboard Pasien (Tahap 6).

## Status Tahap 4 (dashboard Admin)

Selesai: ringkasan, reservasi (setujui/tolak/selesai/batal + pesan WhatsApp + pendaftaran manual), akun & pasien,
layanan, treatment (dengan foto), jadwal praktik (sesi mingguan + penutupan tanggal), edukasi (banyak foto + caption), informasi website.
Edukasi juga bisa dikelola Dokter di `/dashboard/dokter/edukasi` (hak akses sama dengan Admin).

**Setelah login:** Pasien → beranda website; Admin dan Dokter → dashboard masing-masing.

**Wajib untuk fitur "Tambah akun"**: isi `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`
(Supabase → Project Settings → API Keys → `service_role`/secret). Rahasia: jangan dibagikan atau di-commit.
Setelah mengubah `.env.local`, hentikan lalu jalankan ulang `npm run dev`.

Migrasi database yang sudah dijalankan di project: `001_schema`, `002_fix_helper_execute_for_anon`,
`003_edukasi_multi_foto_dan_storage` (bucket foto `media`).

## Status Tahap 3 (autentikasi dan hak akses)

Selesai: registrasi pasien, login, logout, `src/middleware.ts` (sesi + pagar akses), dan pengalihan ke
`/dashboard/admin | dokter | pasien` sesuai role. Isi dashboard dibuat di Tahap 4–6.

**Membuat akun Admin dan Dokter** (sampai halaman kelola akun jadi di Tahap 4):
1. Di Supabase: Authentication → Providers → Email → matikan *Confirm email* (agar daftar tanpa verifikasi email).
2. Daftar dua akun lewat halaman `/daftar` di website (satu untuk admin, satu untuk dokter).
3. Di Supabase SQL Editor, naikkan role-nya (ganti email):
   ```sql
   update public.users set role = 'admin'  where email = 'email-admin@contoh.com';
   update public.users set role = 'dokter' where email = 'email-dokter@contoh.com';
   insert into public.doctor_profiles (user_id, nama_dokter, gelar, foto)
   select id, 'dr. Trika Rahmawati', 'Dipl.CIBTAC, M.MRS, M.Biomed', '/images/dokter-profil.jpg'
   from public.users where email = 'email-dokter@contoh.com';
   ```
4. Keluar lalu masuk lagi: admin diarahkan ke `/dashboard/admin`, dokter ke `/dashboard/dokter`.

## Status Tahap 2 (halaman publik)

Selesai: beranda, profil dokter, layanan, treatment (+detail), edukasi (+detail, filter kategori), kontak.
Semua isi dibaca dari database lewat `KontenPublikRepository`. `.env.local` sudah berisi URL dan kunci publik.
Tombol Masuk/Daftar mengarah ke halaman sementara; formulirnya dibuat di Tahap 3.
Profil dokter dan artikel edukasi tampil sebagai "belum tersedia" sampai akun dokter dibuat dan data diisi (Tahap 5).

## Menjalankan Tahap 1

1. **Buat project Supabase** di supabase.com (region terdekat, misal Singapore).
2. **Jalankan SQL**: buka *SQL Editor* → tempel isi `supabase/migrations/001_schema.sql` → Run.
   Lalu jalankan `supabase/seed.sql` (data contoh + jadwal 14 hari ke depan).
3. **Pengaturan Auth** (Authentication → Providers → Email): untuk demo kuliah, matikan *Confirm email*
   agar pendaftaran tidak butuh verifikasi email.
4. **Isi environment**: salin `.env.example` menjadi `.env.local`, isi URL, anon key, dan service role key
   dari *Project Settings → API*. Service role key bersifat rahasia dan tidak boleh diawali `NEXT_PUBLIC_`.
5. **Install dan jalankan**:
   ```bash
   npm install
   npm run dev      # buka http://localhost:3000, harus tampil judul + 5 kotak warna
   npm run typecheck
   ```
6. **Membuat akun Admin dan Dokter pertama** (sampai halaman kelola akun jadi di Tahap 4):
   daftar akun biasa lewat Authentication → Users → Add user, lalu di SQL Editor:
   ```sql
   update public.users set role = 'admin'  where email = 'admin@contoh.com';
   update public.users set role = 'dokter' where email = 'dokter@contoh.com';
   insert into public.doctor_profiles (user_id, nama_dokter, gelar)
   select id, 'dr. Trika Rahmawati', 'Dipl.CIBTAC, M.MRS, M.Biomed' from public.users where email = 'dokter@contoh.com';
   ```

**Selesai Tahap 1 jika:** halaman awal tampil, tabel muncul di Table Editor (13 tabel), dan dua akun
di langkah 6 punya role yang benar.

## Panduan tiap tahap (sesuai PRD)

| Tahap | Isi | Dianggap selesai jika |
|---|---|---|
| 1. Analisis & persiapan | Skema DB, RLS, kelas domain, palet warna | Langkah di atas berhasil |
| 2. Landing page & halaman publik | Header/navigasi, beranda, profil dokter, layanan, edukasi, treatment, kontak (data dari DB, tanpa login) | Semua halaman publik terbuka tanpa login dan rapi di HP |
| 3. Autentikasi & hak akses | Registrasi pasien, login, logout, `middleware.ts` (refresh sesi + proteksi rute), pengalihan ke dashboard sesuai role | Pasien tidak bisa membuka `/dashboard/admin`; login mengarah ke dashboard yang benar |
| 4. Dashboard Admin | Ringkasan, kelola akun, pasien, layanan, treatment, jadwal, reservasi (setujui/tolak + WhatsApp), pendaftaran manual | Admin bisa memproses reservasi sampai status berubah dan tautan WhatsApp terbuka |
| 5. Dashboard Dokter | Ringkasan angka, daftar pasien disetujui, profil, edukasi, validasi treatment, konsultasi | Dokter tidak bisa melihat reservasi berstatus Menunggu atau Ditolak |
| 6. Dashboard Pasien | Profil, dua formulir terpisah, riwayat, notifikasi | Pasien mengajukan dua jenis reservasi dan melihat statusnya |
| 7. Integrasi & pengujian | Uji alur penuh, jam bentrok, akses lintas role, notifikasi, responsivitas, deploy Vercel | Daftar uji di PRD semuanya lulus |

Cara kerja yang disarankan per tahap: kerjakan satu tahap, jalankan `npm run typecheck`, coba manual
di browser dengan tiga akun (admin, dokter, pasien), baru lanjut.

## Catatan keamanan penting

- Registrasi publik **selalu** menjadi pasien (trigger `handle_new_user` mengabaikan role dari klien).
- Pengguna tidak bisa menaikkan role sendiri (trigger `guard_user_privileged_columns`).
- Pengajuan dan persetujuan reservasi lewat fungsi database (`submit_reservation`, `process_reservation`)
  yang mengunci per tanggal, sehingga dua persetujuan bersamaan tidak bisa bertabrakan jamnya.
- Dokter hanya mendapat angka ringkasan (`reservation_counts`) dan detail reservasi berstatus Disetujui/Selesai.
- Gunakan **data dummy** selama tugas kuliah.
