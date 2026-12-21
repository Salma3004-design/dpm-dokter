/**
 * Aturan jadwal praktik yang dipakai BERSAMA oleh server dan formulir di browser (kelas murni, tanpa database).
 * Database tetap memeriksa ulang semua aturan ini sebagai lapisan pengaman terakhir.
 */
export interface SesiMingguan { id: string; hari: number; nama: string; jam_mulai: string; jam_selesai: string }
export interface Penutupan { tanggal: string; sesi_id: string | null }
export interface JamTerisi { tanggal: string; jam_mulai: string; jam_selesai: string }
export interface SesiPada { sesiId: string; nama: string; jamMulai: string; jamSelesai: string }

/** Data yang diperlukan formulir (dapat dikirim dari server ke komponen klien). */
export interface DataKalender {
  sesi: SesiMingguan[]; tutup: Penutupan[]; terisi: JamTerisi[];
  hariIni: string; menitSekarang: number; maksHari: number; durasiPeriksaUmum: number;
}

export const keMenit = (t: string): number => { const [h, m] = t.split(":"); return Number(h) * 60 + Number(m); };
export const dariMenit = (n: number): string => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const tambahHari = (tanggal: string, n: number): string => new Date(Date.parse(tanggal + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const tampil = (t: string): string => t.slice(0, 5).replace(":", ".");

export class KalenderPraktik {
  constructor(
    private readonly sesi: SesiMingguan[],
    private readonly tutup: Penutupan[],
    private readonly terisi: JamTerisi[],
    private readonly opsi: { hariIni: string; menitSekarang: number; maksHari: number; izinkanLewat?: boolean },
  ) {}

  static hariDalamMinggu(tanggal: string): number { return new Date(tanggal + "T00:00:00Z").getUTCDay(); }

  /** Sesi yang buka pada tanggal itu (sesi aktif untuk harinya, dikurangi penutupan). */
  sesiPada(tanggal: string): SesiPada[] {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return [];
    const hari = KalenderPraktik.hariDalamMinggu(tanggal);
    return this.sesi
      .filter((s) => s.hari === hari)
      .filter((s) => !this.tutup.some((c) => c.tanggal === tanggal && (c.sesi_id === null || c.sesi_id === s.id)))
      .sort((a, b) => keMenit(a.jam_mulai) - keMenit(b.jam_mulai))
      .map((s) => ({ sesiId: s.id, nama: s.nama, jamMulai: s.jam_mulai.slice(0, 5), jamSelesai: s.jam_selesai.slice(0, 5) }));
  }

  jamTerisiPada(tanggal: string): JamTerisi[] {
    return this.terisi.filter((t) => t.tanggal === tanggal).sort((a, b) => keMenit(a.jam_mulai) - keMenit(b.jam_mulai));
  }

  /** Jam mulai paling awal dan paling akhir pada satu sesi agar kunjungan selesai di dalam sesi; null jika durasi tidak muat. */
  batasMulai(s: SesiPada, durasi: number): { awal: string; akhir: string } | null {
    const akhir = keMenit(s.jamSelesai) - durasi;
    return akhir < keMenit(s.jamMulai) ? null : { awal: s.jamMulai, akhir: dariMenit(akhir) };
  }

  /** Daftar alasan pilihan tidak valid (kosong = valid). Pesannya sama dengan pesan dari database. */
  validasiPilihan(tanggal: string, jamMulai: string, durasi: number): string[] {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || !/^\d{2}:\d{2}/.test(jamMulai) || durasi <= 0) return ["Tanggal dan jam wajib dipilih"];
    const { hariIni, menitSekarang, maksHari, izinkanLewat } = this.opsi;
    const mulai = keMenit(jamMulai), selesai = mulai + durasi;
    if (mulai % 5 !== 0) return ["Jam mulai harus kelipatan 5 menit"];
    if (tanggal < hariIni) return ["Jam tersebut sudah lewat"];
    if (!izinkanLewat) {
      if (tanggal > tambahHari(hariIni, maksHari)) return [`Reservasi maksimal ${maksHari} hari ke depan`];
      if (tanggal === hariIni && mulai <= menitSekarang) return ["Jam tersebut sudah lewat"];
    }
    const dalamSesi = this.sesiPada(tanggal).some((s) => keMenit(s.jamMulai) <= mulai && selesai <= keMenit(s.jamSelesai));
    if (!dalamSesi) return ["Jam di luar sesi praktik atau praktik sedang tutup"];
    const bentrok = this.jamTerisiPada(tanggal).some((t) => keMenit(t.jam_mulai) < selesai && mulai < keMenit(t.jam_selesai));
    if (bentrok) return ["Jam tersebut sudah terisi"];
    return [];
  }

  /** Teks rentang kunjungan untuk ditampilkan, mis. "06.10–06.25". */
  static rentang(jamMulai: string, durasi: number): string {
    const m = keMenit(jamMulai);
    return `${tampil(jamMulai)}–${tampil(dariMenit(m + durasi))}`;
  }
}
