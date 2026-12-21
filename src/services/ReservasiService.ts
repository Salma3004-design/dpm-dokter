import { DomainError } from "@/domain/enums";
import type { Reservasi } from "@/domain/Reservasi";
import type { User } from "@/domain/User";
import type { ReservasiRepository } from "@/repositories/ReservasiRepository";

/**
 * Lapisan logika bisnis. Urutan kerja selalu:
 * cek hak akses (User.can) → jalankan aturan domain (Reservasi) → simpan (Repository).
 * Database (RLS + RPC) memeriksa ulang sebagai lapisan pengaman terakhir.
 */
export class ReservasiService {
  constructor(private readonly repo: ReservasiRepository) {}

  async ajukan(reservasi: Reservasi, pengaju: User, atasNamaPasienId?: string): Promise<string> {
    const izin = atasNamaPasienId ? "reservasi:daftarkan-pasien" : "reservasi:ajukan";
    if (!pengaju.can(izin)) throw new DomainError("Anda tidak berhak mengajukan reservasi ini.");

    const errors = reservasi.validasi();
    if (errors.length) throw new DomainError(errors.join("; "));
    return this.repo.simpanPengajuan(reservasi, atasNamaPasienId);
  }

  async setujui(id: string, admin: User): Promise<Reservasi> {
    if (!admin.can("reservasi:proses")) throw new DomainError("Hanya Admin yang dapat menyetujui reservasi.");
    const r = await this.ambil(id);
    r.setujui(admin.id);                       // aturan domain
    await this.repo.proses(id, "setujui");     // persist
    return r;
  }

  async tolak(id: string, alasan: string, admin: User): Promise<Reservasi> {
    if (!admin.can("reservasi:proses")) throw new DomainError("Hanya Admin yang dapat menolak reservasi.");
    const r = await this.ambil(id);
    r.tolak(admin.id, alasan);                 // melempar error jika alasan kosong (BR-11)
    await this.repo.proses(id, "tolak", alasan);
    return r;
  }

  async selesaikan(id: string, admin: User): Promise<void> {
    if (!admin.can("reservasi:proses")) throw new DomainError("Hanya Admin yang dapat menyelesaikan reservasi.");
    const r = await this.ambil(id);
    r.selesaikan(admin.id);
    await this.repo.ubahStatus(id, "selesai");
  }

  async batalkan(id: string, admin: User): Promise<void> {
    if (!admin.can("reservasi:proses")) throw new DomainError("Hanya Admin yang dapat membatalkan reservasi.");
    const r = await this.ambil(id);
    r.batalkan(admin.id);
    await this.repo.ubahStatus(id, "dibatalkan");
  }

  /** Pembatalan oleh pasien: aturan status diperiksa di domain, kepemilikan diperiksa database (RLS + fungsi). */
  async batalkanOlehPasien(id: string, pasien: User): Promise<void> {
    if (!pasien.can("reservasi:ajukan")) throw new DomainError("Hanya pasien yang dapat membatalkan pengajuannya.");
    const r = await this.ambil(id);                       // RLS: pasien hanya bisa memuat miliknya sendiri
    if (r.patientId !== pasien.id) throw new DomainError("Reservasi tidak ditemukan.");
    r.batalkan(pasien.id);
    await this.repo.batalkanMilikSaya(id);
  }

  private async ambil(id: string): Promise<Reservasi> {
    const r = await this.repo.findById(id);
    if (!r) throw new DomainError("Reservasi tidak ditemukan.");
    return r;
  }
}
