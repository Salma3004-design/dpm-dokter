# Panduan Deploy ke Vercel

## Sebelum mulai
- Paket gratis Vercel (Hobby) hanya untuk pemakaian **non-komersial**. Untuk tugas kuliah dan demo, aman. Untuk praktik
  yang benar-benar beroperasi, gunakan paket berbayar (Vercel Pro dan Supabase Pro).
- Paket gratis Supabase: project di-pause bila tidak ada aktivitas selama 7 hari, **tanpa backup otomatis**, penyimpanan
  1 GB. Proyek ini sudah menyertakan ping harian (`vercel.json` → `/api/health`) agar tidak ter-pause.
- Pastikan `npm run typecheck` dan `npm run build` selesai tanpa error di komputer Anda.

## Langkah
1. **Unggah ke GitHub.** Buat repositori (boleh privat). `.gitignore` sudah mengecualikan `.env.local`; pastikan file itu
   **tidak ikut** terunggah (cek di halaman repositori).
2. **Impor di Vercel**: vercel.com → Add New → Project → pilih repositori. Framework otomatis terdeteksi sebagai Next.js.
3. **Isi Environment Variables** (Settings → Environment Variables, semua lingkungan):

   | Nama | Nilai |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | kunci publik (publishable/anon) |
   | `SUPABASE_SERVICE_ROLE_KEY` | kunci rahasia (secret/service_role). **Jangan** diawali `NEXT_PUBLIC_` |
   | `NEXT_PUBLIC_SITE_URL` | alamat website final, mis. `https://dpm-trika.vercel.app` |

4. **Deploy.** Setelah selesai, buka alamat yang diberikan Vercel.
5. **Atur Supabase Auth** (Authentication → URL Configuration): isi **Site URL** dengan alamat website, dan tambahkan
   alamat itu ke **Redirect URLs**. Pastikan *Confirm email* sesuai keinginan (mati untuk demo).
6. **Domain sendiri** (opsional): Vercel → Settings → Domains → Add, lalu ikuti petunjuk DNS. Perbarui `NEXT_PUBLIC_SITE_URL`
   dan Site URL di Supabase.

## Setelah deploy: cek cepat
- [ ] Beranda terbuka dan menampilkan data (bukan halaman "Data belum bisa dimuat").
- [ ] Daftar akun baru, login, keluar berfungsi.
- [ ] Login admin → dashboard admin. Tambah akun berfungsi (membuktikan `SUPABASE_SERVICE_ROLE_KEY` terbaca).
- [ ] Unggah foto edukasi berfungsi.
- [ ] `https://alamat-anda/api/health` mengembalikan `{"status":"ok"}`.
- [ ] Jalankan `supabase/tests/uji_aturan_bisnis.sql` sekali lagi di project produksi.
- [ ] Ikuti daftar uji manual di `docs/PENGUJIAN.md` pada alamat produksi.

## Perawatan
- **Rollback**: Vercel → Deployments → pilih versi sebelumnya → Promote to Production.
- **Pantau pemakaian**: Supabase → Usage (penyimpanan foto dan bandwidth), Vercel → Usage.
- **Backup (paket gratis)**: tidak otomatis. Ekspor berkala (Supabase CLI `supabase db dump`) atau pertimbangkan paket Pro.
- **Rotasi kunci** bila kunci rahasia pernah terbuka: Supabase → Project Settings → API Keys → buat ulang, lalu perbarui di Vercel.
- Jangan pernah membagikan `SUPABASE_SERVICE_ROLE_KEY`; kunci ini melewati seluruh aturan akses.
