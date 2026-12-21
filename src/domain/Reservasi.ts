import { DomainError, type JenisPendaftaran, type StatusReservasi } from "./enums";

export interface ReservasiRow {
  id: string;
  kode_reservasi: string;
  patient_id: string;
  jenis_pendaftaran: JenisPendaftaran;
  treatment_id: string | null;
  tanggal: string;        // YYYY-MM-DD
  jam_mulai: string;      // HH:MM[:SS]
  jam_selesai: string;
  durasi_menit: number;
  sesi_id: string | null;
  keluhan: string;
  riwayat_penyakit: string | null;
  riwayat_alergi: string | null;
  riwayat_treatment: string | null;
  status: StatusReservasi;
  alasan_penolakan: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
}

/** Data dari formulir pasien (sebelum disimpan). */
export interface ReservasiInput {
  patientId: string;
  tanggal: string;        // YYYY-MM-DD, dipilih pasien
  jamMulai: string;       // HH:MM, dipilih pasien (jam selesai dihitung sistem dari durasi layanan)
  keluhan: string;
  riwayatPenyakit?: string;
  riwayatAlergi?: string;
  riwayatTreatment?: string;
  treatmentId?: string;
}

function barisBaru(jenis: JenisPendaftaran, i: ReservasiInput): ReservasiRow {
  return {
    id: "", kode_reservasi: "", patient_id: i.patientId, jenis_pendaftaran: jenis,
    treatment_id: i.treatmentId ?? null, tanggal: i.tanggal, jam_mulai: i.jamMulai, jam_selesai: "", durasi_menit: 0, sesi_id: null, keluhan: i.keluhan,
    riwayat_penyakit: i.riwayatPenyakit ?? null, riwayat_alergi: i.riwayatAlergi ?? null,
    riwayat_treatment: i.riwayatTreatment ?? null, status: "menunggu",
    alasan_penolakan: null, processed_by: null, processed_at: null, created_at: "",
  };
}

/**
 * [OOP] ABSTRACTION + ENCAPSULATION
 * Status reservasi bersifat private dan HANYA berubah lewat method setujui/tolak/dll,
 * sehingga aturan bisnis (BR-06, BR-11) tidak bisa dilewati dari luar kelas.
 */
export abstract class Reservasi {
  private _status: StatusReservasi;
  private _alasanPenolakan: string | null;
  private _diprosesOleh: string | null;

  constructor(protected readonly data: ReservasiRow) {
    this._status = data.status;
    this._alasanPenolakan = data.alasan_penolakan;
    this._diprosesOleh = data.processed_by;
  }

  abstract get jenis(): JenisPendaftaran;
  abstract get labelLayanan(): string;
  /** Validasi khusus tiap jenis formulir (dipanggil oleh validasi()). */
  protected abstract validasiKhusus(): string[];

  get id(): string { return this.data.id; }
  get kode(): string { return this.data.kode_reservasi; }
  get patientId(): string { return this.data.patient_id; }
  get tanggal(): string { return this.data.tanggal; }
  get jamMulai(): string { return this.data.jam_mulai; }
  get status(): StatusReservasi { return this._status; }
  get alasanPenolakan(): string | null { return this._alasanPenolakan; }
  get diprosesOleh(): string | null { return this._diprosesOleh; }
  /** Salinan data mentah untuk dibaca repository. */
  get snapshot(): Readonly<ReservasiRow> { return this.data; }

  /** [OOP] TEMPLATE METHOD: validasi umum + validasi khusus subclass. Mengembalikan daftar error. */
  validasi(): string[] {
    const errors: string[] = [];
    if (!this.data.patient_id) errors.push("Pasien wajib diisi");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.data.tanggal)) errors.push("Tanggal wajib dipilih");
    if (!/^\d{2}:\d{2}/.test(this.data.jam_mulai)) errors.push("Jam mulai wajib dipilih");
    if (!this.data.keluhan.trim()) errors.push("Keluhan wajib diisi");
    return [...errors, ...this.validasiKhusus()];
  }

  /** BR-08: Dokter hanya boleh membuka detail jika Disetujui/Selesai. */
  get dapatDilihatDokter(): boolean {
    return this._status === "disetujui" || this._status === "selesai";
  }

  setujui(adminId: string): void {
    this.pastikanMenunggu();
    this._status = "disetujui";
    this._diprosesOleh = adminId;
  }

  tolak(adminId: string, alasan: string): void {
    this.pastikanMenunggu();
    if (!alasan.trim()) throw new DomainError("Alasan penolakan wajib diisi (BR-11).");
    this._status = "ditolak";
    this._alasanPenolakan = alasan.trim();
    this._diprosesOleh = adminId;
  }

  selesaikan(adminId: string): void {
    if (this._status !== "disetujui") throw new DomainError("Hanya reservasi berstatus Disetujui yang dapat diselesaikan.");
    this._status = "selesai";
    this._diprosesOleh = adminId;
  }

  batalkan(adminId: string): void {
    if (this._status !== "menunggu" && this._status !== "disetujui") {
      throw new DomainError(`Reservasi berstatus "${this._status}" tidak dapat dibatalkan.`);
    }
    this._status = "dibatalkan";
    this._diprosesOleh = adminId;
  }

  private pastikanMenunggu(): void {
    if (this._status !== "menunggu") {
      throw new DomainError(`Reservasi berstatus "${this._status}" tidak dapat diproses lagi.`);
    }
  }

  /** [OOP] FACTORY: membuat subclass yang sesuai dari baris database. */
  static fromRow(row: ReservasiRow): Reservasi {
    return row.jenis_pendaftaran === "periksa_umum"
      ? new ReservasiPeriksaUmum(row)
      : new ReservasiTreatmentAesthetic(row);
  }
}

/** [OOP] INHERITANCE + POLYMORPHISM: formulir Periksa Umum. */
export class ReservasiPeriksaUmum extends Reservasi {
  static baru(input: ReservasiInput): ReservasiPeriksaUmum {
    return new ReservasiPeriksaUmum(barisBaru("periksa_umum", input));
  }
  get jenis(): JenisPendaftaran { return "periksa_umum"; }
  get labelLayanan(): string { return "Periksa Umum"; }
  protected validasiKhusus(): string[] {
    return this.data.treatment_id ? ["Periksa Umum tidak memakai pilihan treatment"] : [];
  }
}

/** [OOP] INHERITANCE + POLYMORPHISM: formulir Treatment Aesthetic. */
export class ReservasiTreatmentAesthetic extends Reservasi {
  static baru(input: ReservasiInput): ReservasiTreatmentAesthetic {
    return new ReservasiTreatmentAesthetic(barisBaru("treatment_aesthetic", input));
  }
  get jenis(): JenisPendaftaran { return "treatment_aesthetic"; }
  get labelLayanan(): string { return "Treatment Aesthetic"; }
  protected validasiKhusus(): string[] {
    return this.data.treatment_id ? [] : ["Treatment yang diminati wajib dipilih"];
  }
}
