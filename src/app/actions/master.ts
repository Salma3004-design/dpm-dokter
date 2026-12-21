"use server";

import { DomainError } from "@/domain/enums";
import { slugify } from "@/lib/format";
import { angka, kembali, teks, type Pesan } from "@/lib/flash";
import { pesanGalat, wajibIzin } from "@/lib/guard";
import { awalanMedia, bacaFoto } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";

const ADMIN = "/dashboard/admin";
type Galat = { code?: string } | null;
const duplikat = (e: Galat) => e?.code === "23505";
const dipakai = (e: Galat) => e?.code === "23503";

// ---------------- Layanan ----------------
export async function simpanLayananAction(fd: FormData) {
  await wajibIzin("layanan:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const id = teks(fd, "id"), nama = teks(fd, "nama");
    if (nama.length < 3) throw new DomainError("Nama layanan minimal 3 karakter.");
    const isi = { nama_layanan: nama, deskripsi: teks(fd, "deskripsi") || null, is_active: fd.get("aktif") !== null };
    const { error } = id
      ? await db.from("services").update(isi).eq("id", id)
      : await db.from("services").insert({ ...isi, slug: slugify(nama) || "layanan" });
    if (duplikat(error)) throw new DomainError("Layanan dengan nama serupa sudah ada.");
    if (error) throw new DomainError("Gagal menyimpan layanan.");
    hasil = { ok: id ? "Layanan diperbarui." : "Layanan ditambahkan." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${ADMIN}/layanan`, hasil);
}

// ---------------- Treatment ----------------
export async function simpanTreatmentAction(fd: FormData) {
  await wajibIzin("treatment:kelola");
  const db = await createClient();
  const id = teks(fd, "id");
  const kembaliKe = id ? `${ADMIN}/treatment/${id}` : `${ADMIN}/treatment/baru`;
  let hasil: Pesan;
  let tujuan = kembaliKe;
  try {
    const nama = teks(fd, "nama"), layananId = teks(fd, "layananId");
    if (nama.length < 3) throw new DomainError("Nama treatment minimal 3 karakter.");
    if (!layananId) throw new DomainError("Pilih layanan untuk treatment ini.");
    const durasi = angka(fd, "durasi");
    if (!Number.isInteger(durasi) || durasi < 5 || durasi > 480) throw new DomainError("Durasi kunjungan harus 5 sampai 480 menit.");
    const hargaMentah = teks(fd, "harga");
    const harga = hargaMentah === "" ? null : angka(fd, "harga");
    if (harga !== null && (!Number.isFinite(harga) || harga < 0)) throw new DomainError("Harga tidak valid.");
    const foto = bacaFoto(teks(fd, "foto"))[0];
    if (foto && !foto.url.startsWith(awalanMedia())) throw new DomainError("Alamat foto tidak valid. Unggah ulang fotonya.");
    const isi = {
      service_id: layananId, nama_treatment: nama, deskripsi: teks(fd, "deskripsi") || null,
      manfaat: teks(fd, "manfaat") || null, indikasi: teks(fd, "indikasi") || null,
      prosedur: teks(fd, "prosedur") || null, perhatian: teks(fd, "perhatian") || null,
      harga, durasi_menit: durasi, gambar: foto?.url ?? null, is_active: fd.get("aktif") !== null,
    };
    const { error } = id ? await db.from("treatments").update(isi).eq("id", id) : await db.from("treatments").insert(isi);
    if (error) throw new DomainError("Gagal menyimpan treatment.");
    tujuan = `${ADMIN}/treatment`;
    hasil = { ok: id ? "Treatment diperbarui." : "Treatment ditambahkan." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(tujuan, hasil);
}

export async function hapusTreatmentAction(fd: FormData) {
  await wajibIzin("treatment:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const { error } = await db.from("treatments").delete().eq("id", teks(fd, "id"));
    if (dipakai(error)) throw new DomainError("Treatment ini sudah dipakai reservasi, jadi tidak bisa dihapus. Nonaktifkan saja.");
    if (error) throw new DomainError("Gagal menghapus treatment.");
    hasil = { ok: "Treatment dihapus." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${ADMIN}/treatment`, hasil);
}

// ---------------- Jadwal praktik: sesi mingguan + penutupan tanggal ----------------
const jadwalPath = `${ADMIN}/jadwal`;
const menit = (t: string) => { const [h, m] = t.split(":"); return Number(h) * 60 + Number(m); };

function cekWaktu(mulai: string, selesai: string) {
  const f = /^\d{2}:\d{2}$/;
  if (!f.test(mulai) || !f.test(selesai)) throw new DomainError("Jam mulai dan jam selesai wajib diisi.");
  if (menit(selesai) <= menit(mulai)) throw new DomainError("Jam selesai harus setelah jam mulai.");
}

async function pastikanTidakBertumpuk(db: Awaited<ReturnType<typeof createClient>>, hari: number, mulai: string, selesai: string, kecualiId?: string) {
  const { data } = await db.from("practice_sessions").select("id, jam_mulai, jam_selesai").eq("hari", hari);
  const bertumpuk = ((data ?? []) as { id: string; jam_mulai: string; jam_selesai: string }[])
    .some((x) => x.id !== kecualiId && menit(x.jam_mulai) < menit(selesai) && menit(mulai) < menit(x.jam_selesai));
  if (bertumpuk) throw new DomainError("Jam sesi bertumpuk dengan sesi lain pada hari yang sama.");
}

export async function tambahSesiAction(fd: FormData) {
  await wajibIzin("jadwal:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const hari = angka(fd, "hari"), nama = teks(fd, "nama"), mulai = teks(fd, "jamMulai"), selesai = teks(fd, "jamSelesai");
    if (!Number.isInteger(hari) || hari < 0 || hari > 6) throw new DomainError("Hari tidak valid.");
    if (nama.length < 2) throw new DomainError("Nama sesi minimal 2 karakter.");
    cekWaktu(mulai, selesai);
    await pastikanTidakBertumpuk(db, hari, mulai, selesai);
    const { error } = await db.from("practice_sessions").insert({ hari, nama, jam_mulai: mulai, jam_selesai: selesai });
    if (duplikat(error)) throw new DomainError("Sudah ada sesi dengan jam mulai yang sama pada hari itu.");
    if (error) throw new DomainError("Gagal menambah sesi.");
    hasil = { ok: "Sesi ditambahkan." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(jadwalPath, hasil);
}

export async function simpanSesiAction(fd: FormData) {
  await wajibIzin("jadwal:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const id = teks(fd, "id"), nama = teks(fd, "nama"), mulai = teks(fd, "jamMulai"), selesai = teks(fd, "jamSelesai");
    if (nama.length < 2) throw new DomainError("Nama sesi minimal 2 karakter.");
    cekWaktu(mulai, selesai);
    const { data: lama } = await db.from("practice_sessions").select("hari").eq("id", id).maybeSingle();
    if (!lama) throw new DomainError("Sesi tidak ditemukan.");
    await pastikanTidakBertumpuk(db, lama.hari as number, mulai, selesai, id);
    const { error } = await db.from("practice_sessions")
      .update({ nama, jam_mulai: mulai, jam_selesai: selesai, is_active: fd.get("aktif") !== null }).eq("id", id);
    if (duplikat(error)) throw new DomainError("Sudah ada sesi dengan jam mulai yang sama pada hari itu.");
    if (error) throw new DomainError("Gagal memperbarui sesi.");
    hasil = { ok: "Sesi diperbarui. Perubahan berlaku untuk pengajuan baru; reservasi yang sudah ada tidak berubah." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(jadwalPath, hasil);
}

export async function hapusSesiAction(fd: FormData) {
  await wajibIzin("jadwal:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const { error } = await db.from("practice_sessions").delete().eq("id", teks(fd, "id"));
    if (error) throw new DomainError("Gagal menghapus sesi.");
    hasil = { ok: "Sesi dihapus. Reservasi lama tetap tersimpan." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(jadwalPath, hasil);
}

export async function tambahTutupAction(fd: FormData) {
  await wajibIzin("jadwal:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const tanggal = teks(fd, "tanggal"), namaSesi = teks(fd, "namaSesi"), alasan = teks(fd, "alasan");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw new DomainError("Tanggal wajib diisi.");
    let sesiId: string | null = null;
    if (namaSesi) {
      const hari = new Date(tanggal + "T00:00:00Z").getUTCDay();
      const { data } = await db.from("practice_sessions").select("id").eq("hari", hari).eq("nama", namaSesi).maybeSingle();
      if (!data) throw new DomainError(`Tidak ada "${namaSesi}" pada hari tanggal tersebut.`);
      sesiId = data.id as string;
    }
    const { error } = await db.from("practice_closures").insert({ tanggal, sesi_id: sesiId, alasan: alasan || null });
    if (duplikat(error)) throw new DomainError("Tanggal (atau sesi) itu sudah ditutup.");
    if (error) throw new DomainError("Gagal menutup tanggal.");
    const { count } = await db.from("reservations").select("id", { count: "exact", head: true })
      .eq("tanggal", tanggal).in("status", ["menunggu", "disetujui"]);
    hasil = { ok: (count ?? 0) > 0
      ? `Tanggal ditutup. Perhatian: sudah ada ${count} reservasi aktif pada tanggal itu. Tinjau di menu Reservasi dan hubungi pasiennya.`
      : "Tanggal ditutup. Pasien tidak bisa lagi memesan pada tanggal itu." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(jadwalPath, hasil);
}

export async function hapusTutupAction(fd: FormData) {
  await wajibIzin("jadwal:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const { error } = await db.from("practice_closures").delete().eq("id", teks(fd, "id"));
    if (error) throw new DomainError("Gagal membuka kembali tanggal.");
    hasil = { ok: "Tanggal dibuka kembali." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(jadwalPath, hasil);
}

// ---------------- Informasi website ----------------
const KUNCI = ["durasi_periksa_umum", "nama_praktik", "nama_dokter", "gelar", "tagline", "nomor_whatsapp", "nomor_tampil", "alamat", "jam_operasional", "instagram_utama", "instagram_kedua"];

export async function simpanInformasiAction(fd: FormData) {
  await wajibIzin("informasi:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const baris = KUNCI.map((key) => ({ key, value: String(fd.get(key) ?? "").trim() }));
    const durasi = Number(baris[0].value);
    if (!Number.isInteger(durasi) || durasi < 5 || durasi > 120) throw new DomainError("Durasi Periksa Umum harus 5 sampai 120 menit.");
    if (!baris[1].value) throw new DomainError("Nama praktik wajib diisi.");
    const wa = baris.find((b) => b.key === "nomor_whatsapp")!;
    if (wa.value && !/^62\d{8,13}$/.test(wa.value)) throw new DomainError("Nomor WhatsApp harus berformat 62…, tanpa spasi atau tanda +. Contoh: 6281252830633");
    const { error } = await db.from("site_settings").upsert(baris, { onConflict: "key" });
    if (error) throw new DomainError("Gagal menyimpan informasi website.");
    hasil = { ok: "Informasi website diperbarui." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${ADMIN}/informasi`, hasil);
}
