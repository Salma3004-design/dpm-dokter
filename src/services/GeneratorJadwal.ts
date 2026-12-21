export interface PolaJadwal {
  dari: string;          // YYYY-MM-DD
  sampai: string;        // YYYY-MM-DD
  hari: number[];        // 0 = Minggu ... 6 = Sabtu
  jamMulai: string;      // HH:MM
  jamSelesai: string;    // HH:MM
  kapasitas: number;
  durasiMenit: number;   // panjang tiap slot
}

export interface SlotJadwal { tanggal: string; jam_mulai: string; jam_selesai: string; kapasitas: number }

const MAKS_HARI = 62;
const MAKS_SLOT = 600;
const menit = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const hhmm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/**
 * [OOP] ENCAPSULATION: seluruh aturan pembuatan jadwal berulang ada di satu kelas
 * (murni, tanpa database, jadi mudah diuji). Slot terakhir boleh lebih pendek
 * (mis. 17.00–17.30 untuk praktik yang selesai 17.30).
 */
export class GeneratorJadwal {
  constructor(private readonly p: PolaJadwal) {}

  validasi(): string[] {
    const e: string[] = [];
    const { dari, sampai, hari, jamMulai, jamSelesai, kapasitas, durasiMenit } = this.p;
    const adaTgl = /^\d{4}-\d{2}-\d{2}$/;
    if (!adaTgl.test(dari) || !adaTgl.test(sampai)) return ["Tanggal awal dan akhir wajib diisi"];
    const selisih = (Date.parse(sampai) - Date.parse(dari)) / 86400000;
    if (selisih < 0) e.push("Tanggal akhir tidak boleh sebelum tanggal awal");
    if (selisih > MAKS_HARI) e.push(`Rentang tanggal maksimal ${MAKS_HARI} hari`);
    if (hari.length === 0) e.push("Pilih minimal satu hari");
    if (!/^\d{2}:\d{2}$/.test(jamMulai) || !/^\d{2}:\d{2}$/.test(jamSelesai)) e.push("Jam mulai dan jam selesai wajib diisi");
    else if (menit(jamSelesai) <= menit(jamMulai)) e.push("Jam selesai harus setelah jam mulai");
    if (!Number.isInteger(kapasitas) || kapasitas < 1 || kapasitas > 50) e.push("Kapasitas harus 1 sampai 50");
    if (!Number.isInteger(durasiMenit) || durasiMenit < 10 || durasiMenit > 480) e.push("Durasi slot harus 10 sampai 480 menit");
    if (e.length === 0 && this.buatSlot().length > MAKS_SLOT) e.push(`Terlalu banyak slot (maksimal ${MAKS_SLOT}). Perkecil rentang tanggal.`);
    return e;
  }

  buatSlot(): SlotJadwal[] {
    const { dari, sampai, hari, jamMulai, jamSelesai, kapasitas, durasiMenit } = this.p;
    const hasil: SlotJadwal[] = [];
    const akhir = menit(jamSelesai);
    for (let t = Date.parse(dari + "T00:00:00Z"); t <= Date.parse(sampai + "T00:00:00Z"); t += 86400000) {
      const d = new Date(t);
      if (!hari.includes(d.getUTCDay())) continue;
      const tanggal = d.toISOString().slice(0, 10);
      for (let m = menit(jamMulai); m < akhir; m += durasiMenit) {
        hasil.push({ tanggal, jam_mulai: hhmm(m), jam_selesai: hhmm(Math.min(m + durasiMenit, akhir)), kapasitas });
      }
    }
    return hasil;
  }
}
