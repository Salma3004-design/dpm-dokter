"use server";

import { kembali, teks, type Pesan } from "@/lib/flash";
import { pesanGalat, wajibIzin } from "@/lib/guard";
import { bacaFoto } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";
import { EdukasiService, type FotoEdukasi } from "@/services/EdukasiService";

export interface EdukasiState {
  galat?: string;
  nilai?: { judul: string; isi: string; status: string; foto: FotoEdukasi[] };
}

/** Admin dan Dokter sama-sama boleh mengunggah/mengubah/menghapus semua edukasi (izin edukasi:kelola). */
export async function simpanEdukasiAction(_: EdukasiState, fd: FormData): Promise<EdukasiState> {
  const user = await wajibIzin("edukasi:kelola");
  const dasar = `/dashboard/${user.role}/edukasi`;
  const id = teks(fd, "id") || undefined;
  const status = teks(fd, "status") === "published" ? "published" : "draft";
  const nilai = { judul: teks(fd, "judul"), isi: String(fd.get("isi") ?? ""), status, foto: bacaFoto(teks(fd, "foto")) };

  try {
    await new EdukasiService(await createClient()).simpan(user, { ...nilai, status }, id);
  } catch (e) {
    return { galat: pesanGalat(e), nilai };   // isian dipertahankan agar tidak perlu mengisi ulang
  }
  kembali(dasar, { ok: status === "published" ? "Edukasi diterbitkan." : "Edukasi disimpan sebagai draf." });
}

export async function hapusEdukasiAction(fd: FormData) {
  const user = await wajibIzin("edukasi:kelola");
  const dasar = `/dashboard/${user.role}/edukasi`;
  let hasil: Pesan;
  try {
    await new EdukasiService(await createClient()).hapus(user, teks(fd, "id"));
    hasil = { ok: "Edukasi dihapus." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(dasar, hasil);
}
