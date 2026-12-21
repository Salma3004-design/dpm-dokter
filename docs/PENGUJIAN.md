# Panduan Pengujian

Pengujian dibagi dua: **otomatis** (aturan bisnis dan keamanan di database, bisa diulang kapan saja) dan **manual**
(tampilan, alur di browser, responsivitas). Centang tiap butir saat menguji.

## A. Pengujian otomatis

| Perintah | Yang diperiksa |
|---|---|
| `supabase/tests/uji_aturan_bisnis.sql` (tempel di Supabase → SQL Editor → Run) | 66 pemeriksaan: BR-01 s/d BR-14, hak akses per role, privasi data pasien, RLS di semua tabel, hash kata sandi, batas unggahan. Hasil muncul sebagai pesan "HASIL UJI"; data uji otomatis dibatalkan. |
| `npm run typecheck` | Kesalahan tipe TypeScript di seluruh kode. Harus tanpa keluaran error. |
| `npm run build` | Build produksi. Harus selesai tanpa error sebelum deploy. |

Prasyarat skrip SQL: sudah ada minimal satu akun admin dan satu akun dokter aktif.
**Ulangi skrip SQL setiap kali skema database atau kebijakan RLS diubah.**

## B. Pengujian manual di browser

Siapkan tiga akun (admin, dokter, pasien) dan **data dummy**. Pakai dua browser/profil berbeda agar bisa login sebagai
dua peran sekaligus.

### Pengunjung (tanpa login)
- [ ] Beranda terbuka; hero, edukasi terbaru (bila ada), layanan, dokter, treatment tampil.
- [ ] Halaman Dokter, Layanan, Treatment (+ detail), Edukasi (+ detail), Kontak terbuka tanpa login.
- [ ] Tombol WhatsApp di Kontak membuka `wa.me` ke nomor yang benar.
- [ ] Membuka `/dashboard/admin`, `/dashboard/dokter`, `/dashboard/pasien` langsung mengarahkan ke Masuk.
- [ ] Menekan "Buat janji" → halaman pilihan formulir → memilih salah satu → diminta masuk/daftar.

### Pasien
- [ ] Daftar akun baru: nama, email, WhatsApp, kata sandi; setelah daftar langsung ke beranda.
- [ ] Pesan error jelas bila: email sudah dipakai, kata sandi < 8 karakter, WhatsApp tidak valid.
- [ ] Setelah login pasien mendarat di **beranda**; header menampilkan "Dashboard" dan "Keluar".
- [ ] Profil: ubah nama, tanggal lahir, jenis kelamin, alamat; tersimpan.
- [ ] Formulir **Periksa Umum** tidak memuat pilihan treatment; formulir **Treatment** memuatnya.
- [ ] Memilih tanggal → sesi → jam mulai sendiri. Lama kunjungan tampil (Periksa Umum 15, Treatment 40, Acupuncture 30 menit) dan jam selesai terhitung otomatis.
- [ ] Hari Sabtu/Minggu, tanggal yang ditutup, jam di luar sesi, jam yang sudah lewat, dan kunjungan yang melewati akhir sesi ditolak dengan pesan jelas.
- [ ] Rentang jam yang sudah disetujui tampil ("Sudah terisi") dan tidak bisa dipesan; jam yang bersebelahan boleh.
- [ ] Acupuncture dipesan lewat formulir Treatment (pilihan "Akupunktur Medik", 30 menit).
- [ ] Kirim pengajuan → muncul di Riwayat berstatus **Menunggu**.
- [ ] Isian formulir tidak hilang bila pengajuan gagal.
- [ ] Setelah admin memproses: notifikasi muncul (lencana angka di menu), isi sesuai (alasan penolakan tampil).
- [ ] Batalkan reservasi yang Menunggu/Disetujui → status Dibatalkan.
- [ ] Mulai konsultasi, kirim pesan; balasan dokter muncul otomatis (≤ 15 detik).
- [ ] Mencoba membuka `/dashboard/admin` atau `/dashboard/dokter` → dialihkan ke dashboard pasien.

### Admin
- [ ] Setelah login langsung ke dashboard admin; ringkasan menghitung pengajuan Menunggu dengan benar.
- [ ] Reservasi: filter jenis dan status bekerja; detail menampilkan data lengkap pasien.
- [ ] **Setujui** → status Disetujui; **Tolak** tanpa alasan ditolak, dengan alasan berhasil.
- [ ] Dua pengajuan yang jamnya bertumpuk: menyetujui yang kedua ditolak sistem ("Jam bentrok…"), dan halaman detail menampilkan peringatan bentrok.
- [ ] Pratinjau pesan WhatsApp sesuai keputusan; tombol "Buka WhatsApp" membuka chat ke nomor pasien dengan pesan terisi.
- [ ] "Tandai sudah ditindaklanjuti" mengubah status catatan.
- [ ] Pendaftaran manual (pasien datang langsung) berhasil; opsi "langsung setujui" bekerja.
- [ ] Akun & Pasien: buat akun dokter/pasien, nonaktifkan lalu coba login dengan akun itu (harus ditolak). Admin tidak bisa menonaktifkan dirinya.
- [ ] Layanan, Treatment (dengan foto dan lama kunjungan), Informasi Website (termasuk lama kunjungan Periksa Umum): tersimpan dan tampil di website.
- [ ] Jadwal Praktik: ubah jam sesi, tambah sesi, dan tutup satu tanggal/satu sesi; pasien langsung tidak bisa memilih tanggal yang ditutup.
- [ ] Edukasi: unggah beberapa foto dengan caption, simpan sebagai draf lalu terbitkan; muncul di beranda setelah hero.

### Dokter
- [ ] Ringkasan menampilkan **angka** pengajuan menunggu, tanpa nama pasien.
- [ ] Menu Pasien hanya berisi pasien berstatus Disetujui/Selesai; membuka alamat detail reservasi yang Menunggu → tidak ditemukan.
- [ ] Konsultasi: membalas dan menutup; setelah ditutup pasien tidak bisa mengirim pesan.
- [ ] Informasi Treatment: simpan → website menampilkan "divalidasi dokter"; setelah admin mengubah isi medis, tanda itu hilang.
- [ ] Edukasi: dokter bisa mengubah dan menghapus edukasi buatan admin.
- [ ] Profil dokter: ganti foto/teks → tampil di beranda dan halaman Dokter.

### Keamanan sisi tampilan
- [ ] Mengetik `<script>alert(1)</script>` di keluhan/caption tidak dieksekusi (tampil sebagai teks).
- [ ] Mengunggah berkas bukan gambar atau > 5 MB ditolak.
- [ ] Setelah Keluar, tombol Back browser tidak membuka kembali halaman dashboard yang berisi data.

### Responsivitas (PRD 11.3)
Uji di DevTools (F12 → ikon perangkat) pada lebar **375**, **768**, **1024**, **1440** px untuk beranda, formulir reservasi,
tabel reservasi admin, dan percakapan konsultasi:
- [ ] Tidak ada gulir horizontal pada halaman (tabel boleh bergulir di dalam kotaknya).
- [ ] Menu mobile (ikon ☰) membuka dan menutup; sidebar dashboard berubah menjadi bilah atas yang bisa digeser.
- [ ] Tombol dan isian cukup besar untuk disentuh; teks terbaca tanpa zoom.
- [ ] Uji di HP sungguhan minimal satu kali (Android atau iPhone).

### Performa (PRD 11.3)
- [ ] Lighthouse (Chrome DevTools → Lighthouse, mode Mobile) pada beranda: perhatikan skor Performance dan Accessibility; catat hasilnya.
- [ ] Beranda dan daftar edukasi memuat gambar kecil (thumbnail), bukan foto penuh (cek tab Network).

## C. Pemetaan ke Kriteria Keberhasilan PRD (bagian 14)

| Kriteria | Dibuktikan oleh |
|---|---|
| Pengunjung melihat landing page, profil, layanan, treatment, edukasi tanpa login | Manual (Pengunjung), SQL FR-26 |
| Pasien registrasi dan login | Manual (Pasien) |
| Periksa Umum dan Treatment Aesthetic dengan formulir khusus | Manual, SQL BR-03 |
| Pasien memilih tanggal dan jam sendiri di dalam sesi praktik | Manual, SQL BR-05, BR-12, uji unit KalenderPraktik |
| Admin melihat, menyetujui, menolak reservasi | Manual, SQL BR-06, BR-11 |
| Admin membuka WhatsApp dengan pesan siap | Manual, uji unit pesan, SQL BR-10 |
| Pasien melihat notifikasi setelah status berubah | Manual, SQL BR-07 |
| Dokter melihat jumlah pengajuan; detail hanya yang disetujui | Manual, SQL BR-08, BR-09 |
| Dokter membuat dan mengelola edukasi | Manual, SQL |
| Seluruh dashboard menerapkan hak akses per role | Manual, SQL BR-02 |
| Dapat digunakan di desktop dan smartphone | Manual (Responsivitas) |
