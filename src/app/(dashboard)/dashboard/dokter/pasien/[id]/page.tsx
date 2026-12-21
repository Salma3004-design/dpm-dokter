import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, StatusBadge, kartu } from "@/components/dashboard/ui";
import { hariTanggal, rentangJam, umur, UUID_RE } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";

export const metadata: Metadata = { title: "Detail pasien" };

type Props = { params: Promise<{ id: string }> };

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3">
      <dt className="text-sm text-sage-700">{label}</dt>
      <dd className="text-sage-900 sm:col-span-2">{children || "—"}</dd>
    </div>
  );
}

export default async function DetailPasienDokter({ params }: Props) {
  await wajibIzin("reservasi:detail-disetujui");
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  // RLS hanya mengizinkan dokter membaca reservasi Disetujui/Selesai; selain itu hasilnya kosong (404).
  const r = await new ReservasiRepository(await createClient()).detailLengkap(id);
  if (!r || !r.reservasi.dapatDilihatDokter) notFound();
  const d = r.reservasi.snapshot;
  const u = umur(r.pasien.tanggalLahir);

  return (
    <>
      <Link href="/dashboard/dokter/pasien" className="text-sm text-sage-700 underline underline-offset-4">Semua pasien</Link>
      <PageHeader judul={r.pasien.nama}><StatusBadge status={r.reservasi.status} /></PageHeader>
      <section className={kartu}>
        <dl className="divide-y divide-sage-100">
          <Baris label="Umur">{u != null ? `${u} tahun` : null}</Baris>
          <Baris label="Jenis kelamin">{r.pasien.jenisKelamin === "laki_laki" ? "Laki-laki" : r.pasien.jenisKelamin === "perempuan" ? "Perempuan" : null}</Baris>
          <Baris label="Layanan">{r.reservasi.labelLayanan}{r.treatmentNama && ` · ${r.treatmentNama}`}</Baris>
          <Baris label="Jadwal">{r.jadwal && `${hariTanggal(r.jadwal.tanggal)}, ${rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai)}`}</Baris>
          <Baris label="Keluhan"><span className="whitespace-pre-line">{d.keluhan}</span></Baris>
          <Baris label="Riwayat penyakit"><span className="whitespace-pre-line">{d.riwayat_penyakit}</span></Baris>
          <Baris label="Riwayat alergi"><span className="whitespace-pre-line">{d.riwayat_alergi}</span></Baris>
          {r.reservasi.jenis === "treatment_aesthetic" && <Baris label="Riwayat treatment"><span className="whitespace-pre-line">{d.riwayat_treatment}</span></Baris>}
        </dl>
      </section>
      <p className="mt-4 text-sm text-sage-700">Data pasien bersifat rahasia dan hanya untuk keperluan pemeriksaan.</p>
    </>
  );
}
