"use server";

import { redirect } from "next/navigation";
import { DomainError } from "@/domain/enums";
import { ReservasiPeriksaUmum, ReservasiTreatmentAesthetic } from "@/domain/Reservasi";
import type { User } from "@/domain/User";
import { kembali, teks, type Pesan } from "@/lib/flash";
import type { ReservasiState } from "@/lib/formState";
import { pesanGalat, wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";
import { susunPesan } from "@/services/PesanReservasi";
import { ReservasiService } from "@/services/ReservasiService";

const DASAR = "/dashboard/admin/reservasi";

interface Konteks { svc: ReservasiService; repo: ReservasiRepository; admin: User; id: string }

async function jalankan(fd: FormData, kerja: (c: Konteks) => Promise<string>): Promise<never> {
  const admin = await wajibIzin("reservasi:proses");
  const id = teks(fd, "id");
  const repo = new ReservasiRepository(await createClient());
  let hasil: Pesan;
  try {
    hasil = { ok: await kerja({ svc: new ReservasiService(repo), repo, admin, id }) };
  } catch (e) {
    hasil = { galat: pesanGalat(e) };
  }
  kembali(`${DASAR}/${id}`, hasil);
}

export async function setujuiAction(fd: FormData) {
  return jalankan(fd, async ({ svc, admin, id }) => {
    await svc.setujui(id, admin);
    return "Reservasi disetujui. Kirim konfirmasi ke pasien lewat WhatsApp.";
  });
}

export async function tolakAction(fd: FormData) {
  return jalankan(fd, async ({ svc, admin, id }) => {
    await svc.tolak(id, teks(fd, "alasan"), admin);
    return "Reservasi ditolak. Kirim pemberitahuan ke pasien lewat WhatsApp.";
  });
}

export async function selesaiAction(fd: FormData) {
  return jalankan(fd, async ({ svc, admin, id }) => { await svc.selesaikan(id, admin); return "Reservasi ditandai selesai."; });
}

export async function batalAction(fd: FormData) {
  return jalankan(fd, async ({ svc, admin, id }) => { await svc.batalkan(id, admin); return "Reservasi dibatalkan. Jam tersebut kembali tersedia."; });
}

export async function tandaiWaAction(fd: FormData) {
  return jalankan(fd, async ({ repo, id }) => {
    const r = await repo.detailLengkap(id);
    const pesan = r ? susunPesan(r) : null;
    if (!pesan) throw new DomainError("Reservasi ini belum memiliki pesan WhatsApp.");
    await repo.tandaiDitindaklanjuti(id, pesan.build());
    return "Ditandai: sudah ditindaklanjuti.";
  });
}

/** Pendaftaran manual oleh Admin untuk pasien (BR-14). Mengembalikan state agar isian tidak hilang bila gagal. */
export async function daftarManualAction(_: ReservasiState, fd: FormData): Promise<ReservasiState> {
  const admin = await wajibIzin("reservasi:daftarkan-pasien");
  const repo = new ReservasiRepository(await createClient());
  const svc = new ReservasiService(repo);
  const langsung = fd.get("langsungSetujui") !== null;
  const nilai = {
    pasienId: teks(fd, "pasienId"), jenis: teks(fd, "jenis"), treatmentId: teks(fd, "treatmentId"), tanggal: teks(fd, "tanggal"),
    jamMulai: teks(fd, "jamMulai"), keluhan: String(fd.get("keluhan") ?? ""), riwayatPenyakit: String(fd.get("riwayatPenyakit") ?? ""),
    riwayatAlergi: String(fd.get("riwayatAlergi") ?? ""), riwayatTreatment: String(fd.get("riwayatTreatment") ?? ""), langsungSetujui: langsung ? "1" : "",
  };
  let tujuan: string;
  try {
    const dasar = {
      patientId: nilai.pasienId, tanggal: nilai.tanggal, jamMulai: nilai.jamMulai, keluhan: nilai.keluhan.trim(),
      riwayatPenyakit: nilai.riwayatPenyakit.trim() || undefined, riwayatAlergi: nilai.riwayatAlergi.trim() || undefined,
      riwayatTreatment: nilai.riwayatTreatment.trim() || undefined,
    };
    const reservasi = nilai.jenis === "treatment_aesthetic"
      ? ReservasiTreatmentAesthetic.baru({ ...dasar, treatmentId: nilai.treatmentId || undefined })
      : ReservasiPeriksaUmum.baru({ ...dasar, riwayatTreatment: undefined });
    const id = await svc.ajukan(reservasi, admin, nilai.pasienId);
    if (langsung) await svc.setujui(id, admin);
    tujuan = `${DASAR}/${id}?ok=${encodeURIComponent(langsung ? "Pendaftaran dibuat dan langsung disetujui." : "Pendaftaran manual dibuat dengan status Menunggu.")}`;
  } catch (e) {
    return { galat: pesanGalat(e), nilai };
  }
  redirect(tujuan);
}
