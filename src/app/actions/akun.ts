"use server";

import { DomainError } from "@/domain/enums";
import { kembali, teks, type Pesan } from "@/lib/flash";
import { pesanGalat, wajibIzin } from "@/lib/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { skemaAkunBaru } from "@/lib/validasi";
import { AkunService } from "@/services/AkunService";

const DASAR = "/dashboard/admin/akun";

export async function buatAkunAction(fd: FormData) {
  const admin = await wajibIzin("akun:kelola");
  let hasil: Pesan;
  try {
    const p = skemaAkunBaru.safeParse({
      nama: teks(fd, "nama"), email: teks(fd, "email"), role: teks(fd, "role"),
      nomorWhatsapp: teks(fd, "nomorWhatsapp"), password: String(fd.get("password") ?? ""),
    });
    if (!p.success) {
      const f = p.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      throw new DomainError(Object.values(f).flat().filter(Boolean)[0] ?? "Isian tidak valid.");
    }
    await new AkunService(createAdminClient()).buat(admin, p.data);
    hasil = { ok: `Akun ${p.data.email} berhasil dibuat. Sampaikan kata sandi sementara kepada pemilik akun.` };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(DASAR, hasil);
}

export async function ubahAktifAction(fd: FormData) {
  const admin = await wajibIzin("akun:kelola");
  let hasil: Pesan;
  try {
    const aktif = teks(fd, "aktif") === "1";
    await new AkunService(createAdminClient()).setAktif(admin, teks(fd, "id"), aktif);
    hasil = { ok: aktif ? "Akun diaktifkan." : "Akun dinonaktifkan. Pemiliknya tidak bisa masuk lagi." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(DASAR, hasil);
}
