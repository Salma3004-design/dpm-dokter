"use server";

import { redirect } from "next/navigation";
import { DomainError } from "@/domain/enums";
import { createClient } from "@/lib/supabase/server";
import { skemaDaftar, skemaMasuk } from "@/lib/validasi";
import { AuthService } from "@/services/AuthService";

export interface FormState {
  galat?: string;                                   // error umum (di atas form)
  kolom?: Record<string, string[] | undefined>;     // error per kolom
  sukses?: string;
  nilai?: Record<string, string>;                   // isian yang dipertahankan (TANPA kata sandi)
}

const teks = (fd: FormData, k: string) => String(fd.get(k) ?? "");

/** Alamat `next` hanya dipakai bila internal dan masih di dalam dashboard milik pengguna (cegah open redirect). */
function tujuanAman(next: string, dashboardPath: string, halamanAwal: string): string {
  const internal = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\");
  return internal && (next === dashboardPath || next.startsWith(dashboardPath + "/")) ? next : halamanAwal;
}

export async function masukAction(_: FormState, fd: FormData): Promise<FormState> {
  const mentah = { email: teks(fd, "email"), password: teks(fd, "password") };
  const hasil = skemaMasuk.safeParse(mentah);
  if (!hasil.success) return { kolom: hasil.error.flatten().fieldErrors, nilai: { email: mentah.email } };

  let tujuan: string;
  try {
    const user = await new AuthService(await createClient()).masuk(hasil.data.email, hasil.data.password);
    tujuan = tujuanAman(teks(fd, "next"), user.dashboardPath, user.halamanAwal); // pasien → beranda, admin/dokter → dashboard
  } catch (e) {
    if (e instanceof DomainError) return { galat: e.message, nilai: { email: mentah.email } };
    throw e;
  }
  redirect(tujuan); // di luar try/catch: redirect bekerja dengan melempar error khusus
}

export async function daftarAction(_: FormState, fd: FormData): Promise<FormState> {
  const mentah = {
    nama: teks(fd, "nama"), email: teks(fd, "email"), nomorWhatsapp: teks(fd, "nomorWhatsapp"),
    password: teks(fd, "password"), konfirmasi: teks(fd, "konfirmasi"),
  };
  const nilai = { nama: mentah.nama, email: mentah.email, nomorWhatsapp: mentah.nomorWhatsapp };
  const hasil = skemaDaftar.safeParse(mentah);
  if (!hasil.success) return { kolom: hasil.error.flatten().fieldErrors, nilai };

  try {
    const { perluVerifikasiEmail } = await new AuthService(await createClient()).daftarPasien({
      nama: hasil.data.nama, email: hasil.data.email,
      password: hasil.data.password, nomorWhatsapp: hasil.data.nomorWhatsapp,
    });
    if (perluVerifikasiEmail) {
      return { sukses: "Pendaftaran berhasil. Periksa email Anda untuk verifikasi, lalu masuk." };
    }
  } catch (e) {
    if (e instanceof DomainError) return { galat: e.message, nilai };
    throw e;
  }
  redirect(tujuanAman(teks(fd, "next"), "/dashboard/pasien", "/")); // pendaftar baru selalu pasien → beranda (atau tujuan semula)
}

export async function keluarAction(): Promise<void> {
  await new AuthService(await createClient()).keluar();
  redirect("/");
}
