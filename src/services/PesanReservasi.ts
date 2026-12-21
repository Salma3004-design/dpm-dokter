import { hariTanggal, rentangJam } from "@/lib/format";
import type { RingkasanReservasi } from "@/repositories/ReservasiRepository";
import { PesanWhatsApp } from "./PesanWhatsApp";

/**
 * Menyusun pesan WhatsApp dari data reservasi. Dipakai halaman (pratinjau + tautan) DAN aksi
 * "tandai sudah ditindaklanjuti", sehingga teks yang tersimpan sama persis dengan yang dikirim.
 * Hanya reservasi Disetujui/Ditolak yang punya pesan.
 */
export function susunPesan(r: RingkasanReservasi): PesanWhatsApp | null {
  const status = r.reservasi.status;
  if ((status !== "disetujui" && status !== "ditolak") || !r.jadwal) return null;
  const layanan = r.treatmentNama ? `${r.reservasi.labelLayanan} (${r.treatmentNama})` : r.reservasi.labelLayanan;
  return PesanWhatsApp.untuk(status, {
    namaPasien: r.pasien.nama,
    tanggal: hariTanggal(r.jadwal.tanggal),
    jam: rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai),
    layanan,
    alasan: r.reservasi.alasanPenolakan ?? undefined,
  });
}
