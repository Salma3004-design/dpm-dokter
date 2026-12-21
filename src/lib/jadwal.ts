import type { SupabaseClient } from "@supabase/supabase-js";
import { geserHari, hariIniWIB } from "@/lib/format";
import type { DataKalender, JamTerisi, Penutupan, SesiMingguan } from "@/lib/kalender";

export const MAKS_HARI_RESERVASI = 30;

/** Memuat data jadwal untuk formulir reservasi (sesi mingguan, penutupan, jam terisi, durasi Periksa Umum). */
export async function muatDataKalender(db: SupabaseClient): Promise<DataKalender> {
  const hariIni = hariIniWIB();
  const batas = geserHari(hariIni, MAKS_HARI_RESERVASI);
  const wib = new Date(Date.now() + 7 * 3600 * 1000);
  const [sesi, tutup, terisi, durasi] = await Promise.all([
    db.from("practice_sessions").select("id, hari, nama, jam_mulai, jam_selesai").eq("is_active", true),
    db.from("practice_closures").select("tanggal, sesi_id").gte("tanggal", hariIni).lte("tanggal", batas),
    db.rpc("get_jam_terisi", { p_dari: hariIni, p_sampai: batas }),
    db.from("site_settings").select("value").eq("key", "durasi_periksa_umum").maybeSingle(),
  ]);
  const menit = Number(durasi.data?.value);
  return {
    sesi: (sesi.data ?? []) as SesiMingguan[],
    tutup: (tutup.data ?? []) as Penutupan[],
    terisi: (terisi.data ?? []) as JamTerisi[],
    hariIni,
    menitSekarang: wib.getUTCHours() * 60 + wib.getUTCMinutes(),
    maksHari: MAKS_HARI_RESERVASI,
    durasiPeriksaUmum: Number.isInteger(menit) && menit > 0 ? menit : 15,
  };
}
