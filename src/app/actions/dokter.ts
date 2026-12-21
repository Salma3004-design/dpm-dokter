"use server";

import { DomainError } from "@/domain/enums";
import { kembali, teks, type Pesan } from "@/lib/flash";
import { pesanGalat, wajibIzin } from "@/lib/guard";
import { awalanMedia, bacaFoto } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";
import { KonsultasiService } from "@/services/KonsultasiService";

const DASAR = "/dashboard/dokter";

export async function simpanProfilAction(fd: FormData) {
  const user = await wajibIzin("profil:kelola");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const nama = teks(fd, "nama_dokter");
    if (nama.length < 3) throw new DomainError("Nama dokter minimal 3 karakter.");
    const foto = bacaFoto(teks(fd, "foto"))[0];
    // Foto harus dari penyimpanan kita, atau aset bawaan website (/images/…)
    if (foto && !foto.url.startsWith(awalanMedia()) && !foto.url.startsWith("/images/")) {
      throw new DomainError("Alamat foto tidak valid. Unggah ulang fotonya.");
    }
    const { data, error } = await db.from("doctor_profiles").update({
      nama_dokter: nama, gelar: teks(fd, "gelar") || null, foto: foto?.url ?? null,
      deskripsi: teks(fd, "deskripsi") || null, pendidikan: teks(fd, "pendidikan") || null, kompetensi: teks(fd, "kompetensi") || null,
      sertifikasi: teks(fd, "sertifikasi") || null, pengalaman: teks(fd, "pengalaman") || null,
    }).eq("user_id", user.id).select("id");
    if (error) throw new DomainError("Gagal menyimpan profil.");
    if (!data?.length) throw new DomainError("Profil dokter belum dibuat. Hubungi admin.");
    hasil = { ok: "Profil diperbarui. Perubahan langsung tampil di website." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${DASAR}/profil`, hasil);
}

/** Dokter menyimpan informasi medis treatment sekaligus menandainya tervalidasi. */
export async function validasiTreatmentAction(fd: FormData) {
  const user = await wajibIzin("treatment:validasi");
  const db = await createClient();
  const id = teks(fd, "id");
  let hasil: Pesan;
  let tujuan = `${DASAR}/treatment/${id}`;
  try {
    const { data, error } = await db.from("treatments").update({
      manfaat: teks(fd, "manfaat") || null, indikasi: teks(fd, "indikasi") || null,
      prosedur: teks(fd, "prosedur") || null, perhatian: teks(fd, "perhatian") || null,
      validated_at: new Date().toISOString(), validated_by: user.id,
    }).eq("id", id).select("id");
    if (error || !data?.length) throw new DomainError("Gagal menyimpan informasi treatment.");
    tujuan = `${DASAR}/treatment`;
    hasil = { ok: "Informasi treatment disimpan dan ditandai tervalidasi dokter." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(tujuan, hasil);
}

export async function kirimPesanAction(fd: FormData) {
  const user = await wajibIzin("konsultasi:balas");
  const id = teks(fd, "id");
  let hasil: Pesan = {};
  try {
    await new KonsultasiService(await createClient()).kirim(user, id, String(fd.get("pesan") ?? ""));
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${DASAR}/konsultasi/${id}`, hasil);
}

export async function tutupKonsultasiAction(fd: FormData) {
  const user = await wajibIzin("konsultasi:balas");
  const id = teks(fd, "id");
  let hasil: Pesan;
  try {
    await new KonsultasiService(await createClient()).tutup(user, id);
    hasil = { ok: "Konsultasi ditutup." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${DASAR}/konsultasi/${id}`, hasil);
}
