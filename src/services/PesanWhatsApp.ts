export interface DataPesan {
  namaPasien: string;
  tanggal: string; // contoh: "Senin, 8 Desember 2026"
  jam: string;     // contoh: "09.00"
  layanan: string;
  alasan?: string;
}

/**
 * [OOP] TEMPLATE METHOD + POLYMORPHISM
 * Kerangka pesan ada di build(); isi tiap jenis pesan diisi subclass.
 * Sistem hanya MEMBUAT tautan wa.me. Admin tetap menekan kirim sendiri (BR-10).
 */
export abstract class PesanWhatsApp {
  constructor(protected readonly data: DataPesan) {}

  abstract get jenisPesan(): "disetujui" | "ditolak";
  protected abstract pembuka(): string;
  protected abstract penutup(): string;

  build(): string {
    return `Halo, Kak ${this.data.namaPasien}. ${this.pembuka()}\n\n${this.penutup()}`;
  }

  buatUrl(nomorWhatsapp: string): string {
    return `https://wa.me/${PesanWhatsApp.normalisasiNomor(nomorWhatsapp)}?text=${encodeURIComponent(this.build())}`;
  }

  /** 0812... / 812... / +62812... → 62812... */
  static normalisasiNomor(nomor: string): string {
    const digit = nomor.replace(/\D/g, "");
    if (digit.startsWith("0")) return "62" + digit.slice(1);
    if (digit.startsWith("8")) return "62" + digit;
    return digit;
  }

  /** [OOP] FACTORY */
  static untuk(jenis: "disetujui" | "ditolak", data: DataPesan): PesanWhatsApp {
    return jenis === "disetujui" ? new PesanDisetujui(data) : new PesanDitolak(data);
  }
}

export class PesanDisetujui extends PesanWhatsApp {
  get jenisPesan() { return "disetujui" as const; }
  protected pembuka(): string {
    return "Kami menginformasikan bahwa pengajuan pendaftaran pemeriksaan/treatment Anda di DPM dr. Trika Rahmawati telah disetujui.";
  }
  protected penutup(): string {
    const d = this.data;
    return `Jadwal pemeriksaan: Tanggal ${d.tanggal}, Jam ${d.jam}, Layanan ${d.layanan}. Terima kasih telah mempercayakan pelayanan kesehatan Anda kepada kami.`;
  }
}

export class PesanDitolak extends PesanWhatsApp {
  get jenisPesan() { return "ditolak" as const; }
  protected pembuka(): string {
    const d = this.data;
    const sebab = d.alasan?.trim() ? ` karena ${d.alasan.trim()}` : "";
    return `Mohon maaf, pengajuan reservasi Anda untuk tanggal ${d.tanggal} pukul ${d.jam} belum dapat kami setujui${sebab}.`;
  }
  protected penutup(): string {
    return "Kami mohon maaf atas ketidaknyamanannya. Apakah Anda bersedia memilih jadwal pemeriksaan lainnya? Terima kasih atas pengertiannya.";
  }
}
