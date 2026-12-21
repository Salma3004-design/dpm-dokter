"use client";

import { useMemo, useState } from "react";
import { type DataKalender, KalenderPraktik } from "@/lib/kalender";

const tampil = (t: string) => t.slice(0, 5).replace(":", ".");
const hariTanggal = (tgl: string) =>
  new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(tgl + "T00:00:00Z"));

/**
 * Pasien memilih tanggal, sesi, lalu jam mulai sendiri. Jam selesai dihitung dari durasi layanan.
 * Aturan yang sama diperiksa ulang oleh server dan database.
 */
export default function PilihWaktu({ data, durasi, izinkanLewat = false, awal }: {
  data: DataKalender; durasi: number; izinkanLewat?: boolean; awal?: { tanggal?: string; jamMulai?: string };
}) {
  const kal = useMemo(
    () => new KalenderPraktik(data.sesi, data.tutup, data.terisi, { hariIni: data.hariIni, menitSekarang: data.menitSekarang, maksHari: data.maksHari, izinkanLewat }),
    [data, izinkanLewat],
  );
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? "");
  const [jamMulai, setJamMulai] = useState(awal?.jamMulai?.slice(0, 5) ?? "");
  const [sesiId, setSesiId] = useState("");

  const sesi = tanggal ? kal.sesiPada(tanggal) : [];
  const dipilih = sesi.find((s) => s.sesiId === sesiId) ?? sesi.find((s) => kal.batasMulai(s, durasi)) ?? null;
  const batas = dipilih && durasi > 0 ? kal.batasMulai(dipilih, durasi) : null;
  const terisi = tanggal ? kal.jamTerisiPada(tanggal) : [];
  const galat = tanggal && jamMulai && durasi > 0 ? kal.validasiPilihan(tanggal, jamMulai, durasi)[0] : undefined;
  const maks = new Date(Date.parse(data.hariIni + "T00:00:00Z") + data.maksHari * 86400000).toISOString().slice(0, 10);

  const cls = "mt-1 w-full rounded-xl border border-sage-300 bg-white px-4 py-2.5 text-ink";
  return (
    <fieldset className="space-y-4">
      <legend className="text-sm font-medium text-sage-900">Tanggal dan jam <span className="text-red-800">*</span></legend>

      <div>
        <label htmlFor="tanggal" className="block text-sm text-sage-800">Tanggal</label>
        <input id="tanggal" name="tanggal" type="date" required min={izinkanLewat ? undefined : data.hariIni} max={izinkanLewat ? undefined : maks}
          value={tanggal} onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setTanggal(e.target.value); setSesiId(""); }} className={cls} />
        <p className="mt-1 text-sm text-sage-700">Praktik dibuka Senin–Jumat dan dapat dipesan hingga {data.maksHari} hari ke depan.</p>
      </div>

      {tanggal && sesi.length === 0 && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">Tidak ada sesi praktik pada {hariTanggal(tanggal)}. Silakan pilih tanggal lain.</p>
      )}

      {sesi.length > 0 && (
        <div role="radiogroup" aria-label="Sesi praktik" className="grid gap-2 sm:grid-cols-2">
          {sesi.map((s) => {
            const muat = kal.batasMulai(s, durasi);
            const aktif = dipilih?.sesiId === s.sesiId;
            return (
              <label key={s.sesiId} className={`rounded-xl border p-3 text-sm ${aktif ? "border-sage-700 bg-sage-100" : "border-sage-300 bg-white"} ${muat ? "cursor-pointer" : "opacity-50"}`}>
                <input type="radio" name="sesiPilihan" value={s.sesiId} disabled={!muat} checked={aktif} onChange={() => setSesiId(s.sesiId)} className="mr-2 accent-sage-700" />
                <span className="font-medium">{s.nama}</span> · {tampil(s.jamMulai)}–{tampil(s.jamSelesai)}
              </label>
            );
          })}
        </div>
      )}

      {dipilih && durasi <= 0 && <p className="text-sm text-sage-700">Pilih treatment terlebih dahulu agar lama kunjungan diketahui.</p>}

      {dipilih && batas && (
        <div>
          <label htmlFor="jamMulai" className="block text-sm text-sage-800">Jam mulai ({tampil(batas.awal)}–{tampil(batas.akhir)})</label>
          <input id="jamMulai" name="jamMulai" type="time" required step={300} min={batas.awal} max={batas.akhir}
            value={jamMulai} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setJamMulai(e.target.value)} className={cls} />
          {jamMulai && !galat && <p role="status" className="mt-2 text-sm text-sage-800">Kunjungan Anda: <strong>{KalenderPraktik.rentang(jamMulai, durasi)}</strong> ({durasi} menit)</p>}
          {galat && <p role="alert" className="mt-2 text-sm text-red-900">{galat}.</p>}
          {terisi.length > 0 && (
            <p className="mt-2 text-sm text-sage-700">Sudah terisi (disetujui): {terisi.map((t) => `${tampil(t.jam_mulai)}–${tampil(t.jam_selesai)}`).join(", ")}</p>
          )}
          <p className="mt-2 text-sm text-sage-700">Waktu Anda baru pasti setelah admin menyetujui pengajuan.</p>
        </div>
      )}
      {/* Nilai yang dikirim saat sesi belum dipilih/tidak muat tetap dibawa agar server memberi pesan yang jelas */}
      {!(dipilih && batas) && <><input type="hidden" name="jamMulai" value={jamMulai} /></>}
    </fieldset>
  );
}
