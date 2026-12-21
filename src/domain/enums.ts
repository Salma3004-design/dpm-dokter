export type Role = "admin" | "dokter" | "pasien";
export type JenisPendaftaran = "periksa_umum" | "treatment_aesthetic";
export type StatusReservasi = "menunggu" | "disetujui" | "ditolak" | "selesai" | "dibatalkan";

/** Error untuk pelanggaran aturan bisnis (BR-xx). Pesannya aman ditampilkan ke pengguna. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}
