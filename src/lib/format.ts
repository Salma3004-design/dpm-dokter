import { PesanWhatsApp } from "@/services/PesanWhatsApp";

export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const tanggalID = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));

/** Memecah teks panjang menjadi paragraf (dipisah baris kosong). Dirender sebagai teks biasa, aman dari XSS. */
export const paragraf = (t: string | null | undefined): string[] =>
  (t ?? "").split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);

export const ringkas = (t: string | null | undefined, maks = 150): string => {
  const s = (t ?? "").replace(/\s+/g, " ").trim();
  return s.length <= maks ? s : s.slice(0, maks).replace(/\s+\S*$/, "") + "…";
};

export const waUrl = (nomor: string, pesan?: string): string =>
  `https://wa.me/${PesanWhatsApp.normalisasiNomor(nomor)}${pesan ? `?text=${encodeURIComponent(pesan)}` : ""}`;

/** "dr. Trika Rahmawati" → "TR" */
export const inisial = (nama: string): string =>
  nama.replace(/^dr\.?\s*/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "2026-12-10" → "Kamis, 10 Desember 2026" */
export const hariTanggal = (tanggal: string) =>
  new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(tanggal + "T00:00:00Z"));

/** "06:00:00" → "06.00" */
export const jam = (t: string) => t.slice(0, 5).replace(":", ".");

export const rentangJam = (mulai: string, selesai: string) => `${jam(mulai)}–${jam(selesai)}`;

/** "Perawatan Kulit: Kenapa Penting?" → "perawatan-kulit-kenapa-penting" */
export const slugify = (teks: string): string =>
  teks.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/g, "");

/** Tanggal hari ini menurut WIB, format YYYY-MM-DD. */
export const hariIniWIB = (): string => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

/** Menambah/mengurangi hari pada tanggal YYYY-MM-DD. */
export const geserHari = (tanggal: string, n: number): string =>
  new Date(Date.parse(tanggal + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

/** Umur dalam tahun dari tanggal lahir YYYY-MM-DD (null bila belum diisi). */
export const umur = (lahir: string | null, acuan: string = hariIniWIB()): number | null => {
  if (!lahir) return null;
  const [y, m, d] = lahir.split("-").map(Number);
  const [ay, am, ad] = acuan.split("-").map(Number);
  return ay - y - (am < m || (am === m && ad < d) ? 1 : 0);
};

/** Satu baris isi profil: "tahun | uraian" (baris), "- butir", atau teks biasa. */
export type BarisProfil =
  | { tipe: "baris"; kiri: string; kanan: string }
  | { tipe: "butir"; isi: string }
  | { tipe: "teks"; isi: string };

export const parseDaftar = (t: string | null | undefined): BarisProfil[] =>
  (t ?? "").split("\n").map((x) => x.trim()).filter(Boolean).map((x): BarisProfil => {
    if (x.startsWith("- ")) return { tipe: "butir", isi: x.slice(2).trim() };
    const i = x.indexOf(" | ");
    if (i > 0) return { tipe: "baris", kiri: x.slice(0, i).trim(), kanan: x.slice(i + 3).trim() };
    return { tipe: "teks", isi: x };
  });
