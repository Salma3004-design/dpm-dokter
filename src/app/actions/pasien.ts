"use server";

import { redirect } from "next/navigation";
import { DomainError } from "@/domain/enums";
import { ReservasiPeriksaUmum, ReservasiTreatmentAesthetic } from "@/domain/Reservasi";
import { kembali, teks, type Pesan } from "@/lib/flash";
import { pesanGalat, wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import type { ReservasiState } from "@/lib/formState";
import { skemaProfilPasien } from "@/lib/validasi";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";
import { KonsultasiService } from "@/services/KonsultasiService";
import { ReservasiService } from "@/services/ReservasiService";

const DASAR = "/dashboard/pasien";

// ---------------- Profil ----------------
export async function simpanProfilPasienAction(fd: FormData) {
  const pasien = await wajibIzin("profil:pasien");
  const db = await createClient();
  let hasil: Pesan;
  try {
    const p = skemaProfilPasien.safeParse({
      nama: teks(fd, "nama"), nomorWhatsapp: teks(fd, "nomorWhatsapp"), tanggalLahir: teks(fd, "tanggalLahir"),
      jenisKelamin: teks(fd, "jenisKelamin"), alamat: teks(fd, "alamat"),
    });
    if (!p.success) {
      const f = p.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      throw new DomainError(Object.values(f).flat().filter(Boolean)[0] ?? "Isian tidak valid.");
    }
    const [a, b] = await Promise.all([
      db.from("users").update({ name: p.data.nama }).eq("id", pasien.id),
      db.from("patient_profiles").upsert({
        user_id: pasien.id, nomor_whatsapp: p.data.nomorWhatsapp, tanggal_lahir: p.data.tanggalLahir,
        jenis_kelamin: p.data.jenisKelamin, alamat: p.data.alamat || null,
      }, { onConflict: "user_id" }),
    ]);
    if (a.error || b.error) throw new DomainError("Gagal menyimpan profil.");
    hasil = { ok: "Profil diperbarui." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${DASAR}/profil`, hasil);
}

// ---------------- Reservasi (dua formulir terpisah) ----------------
export async function ajukanReservasiAction(_: ReservasiState, fd: FormData): Promise<ReservasiState> {
  const pasien = await wajibIzin("reservasi:ajukan");
  const aesthetic = teks(fd, "jenis") === "treatment_aesthetic";
  const nilai = {
    jenis: aesthetic ? "treatment_aesthetic" : "periksa_umum", tanggal: teks(fd, "tanggal"), jamMulai: teks(fd, "jamMulai"),
    treatmentId: teks(fd, "treatmentId"), keluhan: String(fd.get("keluhan") ?? ""),
    riwayatPenyakit: String(fd.get("riwayatPenyakit") ?? ""), riwayatAlergi: String(fd.get("riwayatAlergi") ?? ""),
    riwayatTreatment: String(fd.get("riwayatTreatment") ?? ""),
  };
  let tujuan: string;
  try {
    const db = await createClient();
    const { data: profil } = await db.from("patient_profiles").select("nomor_whatsapp").eq("user_id", pasien.id).maybeSingle();
    if (!profil?.nomor_whatsapp) {
      throw new DomainError("Lengkapi nomor WhatsApp di halaman Profil dulu agar admin dapat mengonfirmasi jadwal Anda.");
    }
    const dasar = {
      patientId: pasien.id, tanggal: nilai.tanggal, jamMulai: nilai.jamMulai, keluhan: nilai.keluhan.trim(),
      riwayatPenyakit: nilai.riwayatPenyakit.trim() || undefined, riwayatAlergi: nilai.riwayatAlergi.trim() || undefined,
    };
    const reservasi = aesthetic
      ? ReservasiTreatmentAesthetic.baru({ ...dasar, riwayatTreatment: nilai.riwayatTreatment.trim() || undefined, treatmentId: nilai.treatmentId || undefined })
      : ReservasiPeriksaUmum.baru(dasar);
    const id = await new ReservasiService(new ReservasiRepository(db)).ajukan(reservasi, pasien);
    tujuan = `${DASAR}/riwayat/${id}?ok=${encodeURIComponent("Pengajuan terkirim. Admin akan mengonfirmasi jadwal Anda lewat WhatsApp.")}`;
  } catch (e) {
    return { galat: pesanGalat(e), nilai };   // isian dipertahankan
  }
  redirect(tujuan);
}

export async function batalkanReservasiAction(fd: FormData) {
  const pasien = await wajibIzin("reservasi:ajukan");
  const id = teks(fd, "id");
  let hasil: Pesan;
  try {
    await new ReservasiService(new ReservasiRepository(await createClient())).batalkanOlehPasien(id, pasien);
    hasil = { ok: "Reservasi dibatalkan." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${DASAR}/riwayat/${id}`, hasil);
}

// ---------------- Notifikasi ----------------
export async function bacaNotifikasiAction(fd: FormData) {
  const pasien = await wajibIzin("reservasi:ajukan");
  const db = await createClient();
  const id = teks(fd, "id");
  let q = db.from("notifications").update({ is_read: true }).eq("user_id", pasien.id).eq("is_read", false);
  if (id && id !== "semua") q = q.eq("id", id);
  await q;
  kembali(`${DASAR}/notifikasi`, {});
}

// ---------------- Konsultasi ----------------
export async function mulaiKonsultasiAction(fd: FormData) {
  const pasien = await wajibIzin("konsultasi:mulai");
  const db = await createClient();
  let tujuan = `${DASAR}/konsultasi`;
  let hasil: Pesan;
  try {
    const { data: dokter } = await db.from("doctor_profiles").select("user_id").limit(1).maybeSingle();
    if (!dokter) throw new DomainError("Belum ada dokter yang dapat dihubungi saat ini.");
    const id = await new KonsultasiService(db).mulai(pasien, dokter.user_id as string, teks(fd, "topik"), String(fd.get("pesan") ?? ""));
    tujuan = `${DASAR}/konsultasi/${id}`;
    hasil = { ok: "Konsultasi dimulai. Dokter akan membalas di halaman ini." };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(tujuan, hasil);
}

export async function kirimPesanPasienAction(fd: FormData) {
  const pasien = await wajibIzin("konsultasi:mulai");
  const id = teks(fd, "id");
  let hasil: Pesan = {};
  try {
    await new KonsultasiService(await createClient()).kirim(pasien, id, String(fd.get("pesan") ?? ""));
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${DASAR}/konsultasi/${id}`, hasil);
}
