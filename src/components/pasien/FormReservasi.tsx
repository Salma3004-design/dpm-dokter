"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { AreaTeks, Centang, Pilihan } from "@/components/dashboard/ui";
import type { ReservasiState } from "@/lib/formState";
import type { DataKalender } from "@/lib/kalender";
import PilihWaktu from "./PilihWaktu";

export interface PilihanTreatment { id: string; nama: string; durasi: number }
type Jenis = "periksa_umum" | "treatment_aesthetic";

/**
 * Satu komponen untuk dua formulir terpisah (Periksa Umum / Treatment) dan untuk pendaftaran manual Admin.
 * Lama kunjungan: Periksa Umum mengikuti pengaturan, Treatment mengikuti treatment yang dipilih (Acupuncture 30, Aesthetic 40).
 */
export default function FormReservasi({ peran, jenisTetap, kalender, treatment = [], treatmentAwal, pasien = [], aksi }: {
  peran: "pasien" | "admin"; jenisTetap?: Jenis; kalender: DataKalender; treatment?: PilihanTreatment[]; treatmentAwal?: string;
  pasien?: { id: string; nama: string; email: string }[]; aksi: (prev: ReservasiState, fd: FormData) => Promise<ReservasiState>;
}) {
  const [state, jalankan] = useActionState<ReservasiState, FormData>(aksi, {});
  const n = state.nilai;
  const [jenisPilih, setJenisPilih] = useState<Jenis>((n?.jenis as Jenis) ?? "periksa_umum");
  const jenis: Jenis = jenisTetap ?? jenisPilih;
  const [treatmentId, setTreatmentId] = useState(n?.treatmentId ?? treatmentAwal ?? "");
  const durasi = jenis === "periksa_umum" ? kalender.durasiPeriksaUmum : treatment.find((t) => t.id === treatmentId)?.durasi ?? 0;
  const aesthetic = jenis === "treatment_aesthetic";

  return (
    <form action={jalankan} className="space-y-5">
      {state.galat && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-900">{state.galat}</p>}

      {peran === "admin" && (
        <>
          <Pilihan label="Pasien" name="pasienId" required kosong="Pilih pasien…" defaultValue={n?.pasienId} opsi={pasien.map((p) => [p.id, `${p.nama} (${p.email})`])} />
          <fieldset>
            <legend className="text-sm font-medium text-sage-900">Jenis pendaftaran</legend>
            <div className="mt-2 flex flex-wrap gap-6 text-sm">
              {([["periksa_umum", "Periksa Umum"], ["treatment_aesthetic", "Treatment / Acupuncture"]] as [Jenis, string][]).map(([v, l]) => (
                <label key={v} className="flex items-center gap-2">
                  <input type="radio" name="jenis" value={v} checked={jenisPilih === v} onChange={() => setJenisPilih(v)} className="accent-sage-700" /> {l}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
      {peran === "pasien" && <input type="hidden" name="jenis" value={jenis} />}

      {aesthetic && (
        <div>
          <label htmlFor="treatmentId" className="block text-sm font-medium text-sage-900">Treatment <span className="text-red-800">*</span></label>
          <select id="treatmentId" name="treatmentId" required value={treatmentId} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setTreatmentId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-sage-300 bg-white px-4 py-2.5 text-ink">
            <option value="">Pilih treatment…</option>
            {treatment.map((t) => <option key={t.id} value={t.id}>{t.nama} ({t.durasi} menit)</option>)}
          </select>
        </div>
      )}

      <PilihWaktu data={kalender} durasi={durasi} izinkanLewat={peran === "admin"} awal={{ tanggal: n?.tanggal, jamMulai: n?.jamMulai }} />

      <AreaTeks label="Keluhan" name="keluhan" rows={4} required defaultValue={n?.keluhan} hint="Ceritakan keluhan atau tujuan kunjungan." />
      <AreaTeks label="Riwayat penyakit" name="riwayatPenyakit" rows={2} defaultValue={n?.riwayatPenyakit} hint="Opsional." />
      <AreaTeks label="Riwayat alergi" name="riwayatAlergi" rows={2} defaultValue={n?.riwayatAlergi} hint="Opsional, misalnya alergi obat atau bahan tertentu." />
      {aesthetic && <AreaTeks label="Riwayat treatment sebelumnya" name="riwayatTreatment" rows={2} defaultValue={n?.riwayatTreatment} hint="Opsional." />}

      {peran === "admin" && <Centang label="Langsung setujui (pasien sudah dikonfirmasi)" name="langsungSetujui" defaultChecked={n?.langsungSetujui === "1"} />}

      <div className="pt-1"><SubmitButton menunggu="Mengirim…">{peran === "admin" ? "Simpan pendaftaran" : "Kirim pengajuan"}</SubmitButton></div>
      {peran === "pasien" && <p className="text-sm text-sage-700">Pengajuan akan diperiksa admin. Jadwal baru pasti setelah Anda menerima konfirmasi.</p>}
    </form>
  );
}
