import type { SupabaseClient } from "@supabase/supabase-js";
import { Reservasi, type ReservasiRow } from "@/domain/Reservasi";
import { DomainError, type JenisPendaftaran, type StatusReservasi } from "@/domain/enums";

export class RepositoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RepositoryError";
  }
}

export interface RingkasanReservasi {
  reservasi: Reservasi;
  pasien: { nama: string; email: string; whatsapp: string | null; tanggalLahir: string | null; jenisKelamin: string | null };
  jadwal: { tanggal: string; jam_mulai: string; jam_selesai: string } | null;
  treatmentNama: string | null;
  tglPengajuan: string;
}

export interface CatatanWhatsapp { jenis: "disetujui" | "ditolak"; status: "belum_ditindaklanjuti" | "sudah_ditindaklanjuti" }

/** [OOP] ABSTRACTION: kontrak umum repository (bisa dipakai tabel lain nanti). */
export interface IRepository<T> {
  findById(id: string): Promise<T | null>;
}

/**
 * Satu-satunya kelas yang tahu cara bicara ke tabel `reservations`.
 * Client Supabase di-INJECT lewat constructor (Dependency Injection),
 * jadi RLS mengikuti pengguna yang sedang login.
 */
export class ReservasiRepository implements IRepository<Reservasi> {
  constructor(private readonly db: SupabaseClient) {}

  async findById(id: string): Promise<Reservasi | null> {
    const { data, error } = await this.db.from("reservations").select("*").eq("id", id).maybeSingle();
    if (error) throw new RepositoryError(error.message);
    return data ? Reservasi.fromRow(data as ReservasiRow) : null;
  }

  async findByPasien(patientId: string): Promise<Reservasi[]> {
    const { data, error } = await this.db
      .from("reservations").select("*").eq("patient_id", patientId)
      .order("created_at", { ascending: false });
    if (error) throw new RepositoryError(error.message);
    return (data as ReservasiRow[]).map((r) => Reservasi.fromRow(r));
  }

  async findByJenisDanStatus(jenis: JenisPendaftaran, status: StatusReservasi): Promise<Reservasi[]> {
    const { data, error } = await this.db
      .from("reservations").select("*").eq("jenis_pendaftaran", jenis).eq("status", status)
      .order("created_at", { ascending: true });
    if (error) throw new RepositoryError(error.message);
    return (data as ReservasiRow[]).map((r) => Reservasi.fromRow(r));
  }

  /** Menyimpan lewat fungsi database (memeriksa sesi, durasi, dan bentrok secara atomik). Mengembalikan id baru. */
  async simpanPengajuan(r: Reservasi, atasNamaPasienId?: string): Promise<string> {
    const s = r.snapshot;
    const { data, error } = await this.db.rpc("submit_reservation", {
      p_jenis: s.jenis_pendaftaran,
      p_tanggal: s.tanggal,
      p_jam_mulai: s.jam_mulai,
      p_keluhan: s.keluhan,
      p_riwayat_penyakit: s.riwayat_penyakit,
      p_riwayat_alergi: s.riwayat_alergi,
      p_riwayat_treatment: s.riwayat_treatment,
      p_treatment_id: s.treatment_id,
      p_patient_id: atasNamaPasienId ?? null,
    });
    if (error) throw this.galatPengajuan(error.message);
    return data as string;
  }

  /** Pesan dari aturan database yang memang ditujukan untuk pengguna diteruskan; sisanya tetap galat umum. */
  private galatPengajuan(pesan: string): Error {
        const aman = [
      "Jam tersebut sudah terisi", "Jam tersebut sudah lewat", "Jam di luar sesi praktik atau praktik sedang tutup",
      "Anda sudah memiliki pengajuan pada jam yang sama", "Reservasi maksimal 30 hari ke depan",
      "Jam mulai harus kelipatan 5 menit", "Tanggal dan jam wajib dipilih",
      "Treatment tidak valid atau tidak aktif", "Keluhan wajib diisi",
    ];
    const cocok = aman.find((m) => pesan.includes(m));
    return cocok ? new DomainError(cocok + ".") : new RepositoryError(pesan);
  }

  /** Pasien membatalkan reservasinya sendiri (fungsi database memeriksa kepemilikan dan status). */
  async batalkanMilikSaya(id: string): Promise<void> {
    const { error } = await this.db.rpc("cancel_my_reservation", { p_id: id });
    if (error) throw new RepositoryError(error.message);
  }

  async proses(id: string, aksi: "setujui" | "tolak", alasan?: string): Promise<void> {
    const { error } = await this.db.rpc("process_reservation", {
      p_id: id, p_aksi: aksi, p_alasan: alasan ?? null,
    });
    if (error) {
      const aman = ["Jam bentrok dengan reservasi lain yang sudah disetujui", "Alasan penolakan wajib diisi",
        "Hanya pengajuan berstatus Menunggu yang dapat diproses", "Reservasi tidak ditemukan"];
      const cocok = aman.find((m) => error.message.includes(m));
      throw cocok ? new DomainError(cocok + ".") : new RepositoryError(error.message);
    }
  }

  async daftarLengkap(f: { jenis?: JenisPendaftaran; status?: StatusReservasi | StatusReservasi[]; batas?: number } = {}): Promise<RingkasanReservasi[]> {
    let q = this.db.from("reservations").select("*").order("created_at", { ascending: false }).limit(f.batas ?? 100);
    if (f.jenis) q = q.eq("jenis_pendaftaran", f.jenis);
    if (Array.isArray(f.status)) q = q.in("status", f.status);
    else if (f.status) q = q.eq("status", f.status);
    const { data, error } = await q;
    if (error) throw new RepositoryError(error.message);
    return this.lengkapi((data ?? []) as ReservasiRow[]);
  }

  async detailLengkap(id: string): Promise<RingkasanReservasi | null> {
    const { data, error } = await this.db.from("reservations").select("*").eq("id", id).maybeSingle();
    if (error) throw new RepositoryError(error.message);
    if (!data) return null;
    return (await this.lengkapi([data as ReservasiRow]))[0] ?? null;
  }

  /** Menggabungkan data pasien, jadwal, dan treatment lewat query terpisah (tanpa embed, mudah diuji). */
  private async lengkapi(rows: ReservasiRow[]): Promise<RingkasanReservasi[]> {
    if (rows.length === 0) return [];
    const uniq = (a: (string | null)[]) => [...new Set(a.filter((x): x is string => !!x))];
    const [u, pp, t] = await Promise.all([
      this.db.from("users").select("id, name, email").in("id", uniq(rows.map((r) => r.patient_id))),
      this.db.from("patient_profiles").select("user_id, nomor_whatsapp, tanggal_lahir, jenis_kelamin").in("user_id", uniq(rows.map((r) => r.patient_id))),
      this.db.from("treatments").select("id, nama_treatment").in("id", uniq(rows.map((r) => r.treatment_id))),
    ]);
    for (const h of [u, pp, t]) if (h.error) throw new RepositoryError(h.error.message);
    const peta = <T extends Record<string, unknown>>(arr: T[] | null, kunci: keyof T) =>
      new Map((arr ?? []).map((x) => [x[kunci] as string, x]));
    const mu = peta(u.data, "id"), mp = peta(pp.data, "user_id"), mt = peta(t.data, "id");
    return rows.map((r) => ({
      reservasi: Reservasi.fromRow(r),
      pasien: {
        nama: (mu.get(r.patient_id)?.name as string) ?? "(pasien dihapus)",
        email: (mu.get(r.patient_id)?.email as string) ?? "",
        whatsapp: (mp.get(r.patient_id)?.nomor_whatsapp as string | null) ?? null,
        tanggalLahir: (mp.get(r.patient_id)?.tanggal_lahir as string | null) ?? null,
        jenisKelamin: (mp.get(r.patient_id)?.jenis_kelamin as string | null) ?? null,
      },
      jadwal: { tanggal: r.tanggal, jam_mulai: r.jam_mulai, jam_selesai: r.jam_selesai },
      treatmentNama: r.treatment_id ? ((mt.get(r.treatment_id)?.nama_treatment as string) ?? null) : null,
      tglPengajuan: r.created_at,
    }));
  }

  /** Reservasi yang SUDAH disetujui/selesai dan jamnya bertumpuk dengan rentang ini (untuk peringatan sebelum menyetujui). */
  async bentrokDengan(tanggal: string, mulai: string, selesai: string, kecualiId: string): Promise<RingkasanReservasi[]> {
    const { data, error } = await this.db.from("reservations").select("*")
      .eq("tanggal", tanggal).in("status", ["disetujui", "selesai"]).neq("id", kecualiId);
    if (error) throw new RepositoryError(error.message);
    const rows = ((data ?? []) as ReservasiRow[]).filter((r) => r.jam_mulai < selesai && mulai < r.jam_selesai);
    return this.lengkapi(rows);
  }

  /** Hanya untuk transisi yang sudah divalidasi domain (selesai / dibatalkan). */
  async ubahStatus(id: string, status: "selesai" | "dibatalkan"): Promise<void> {
    const { error } = await this.db.from("reservations").update({ status }).eq("id", id);
    if (error) throw new RepositoryError(error.message);
  }

  /** Ringkasan jumlah per jenis dan status (fungsi database; Dokter hanya mendapat angka, BR-09). */
  async hitungRingkasan(): Promise<Record<string, number>> {
    const { data, error } = await this.db.rpc("reservation_counts");
    if (error) throw new RepositoryError(error.message);
    const hasil: Record<string, number> = {};
    for (const r of (data ?? []) as { jenis: string; status: string; total: number | string }[]) {
      hasil[`${r.jenis}:${r.status}`] = Number(r.total);
    }
    return hasil;
  }

  async catatanWhatsapp(reservasiId: string): Promise<CatatanWhatsapp | null> {
    const { data, error } = await this.db.from("whatsapp_logs").select("message_type, follow_up_status")
      .eq("reservation_id", reservasiId).order("created_at", { ascending: false }).limit(1);
    if (error) throw new RepositoryError(error.message);
    const r = (data ?? [])[0];
    return r ? { jenis: r.message_type, status: r.follow_up_status } : null;
  }

  async tandaiDitindaklanjuti(reservasiId: string, isiPesan: string): Promise<void> {
    const { error } = await this.db.from("whatsapp_logs")
      .update({ follow_up_status: "sudah_ditindaklanjuti", message_content: isiPesan })
      .eq("reservation_id", reservasiId);
    if (error) throw new RepositoryError(error.message);
  }
}
