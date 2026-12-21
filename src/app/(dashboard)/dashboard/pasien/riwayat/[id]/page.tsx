import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { batalkanReservasiAction } from "@/app/actions/pasien";
import { Flash, PageHeader, StatusBadge, Tombol, kartu } from "@/components/dashboard/ui";
import { hariTanggal, rentangJam, tanggalID, UUID_RE } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";

export const metadata: Metadata = { title: "Detail reservasi" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; galat?: string }> };

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3">
      <dt className="text-sm text-sage-700">{label}</dt>
      <dd className="text-sage-900 sm:col-span-2">{children || "—"}</dd>
    </div>
  );
}

const PESAN_STATUS = {
  menunggu: "Pengajuan Anda sedang diperiksa admin. Anda akan dihubungi lewat WhatsApp.",
  disetujui: "Pengajuan disetujui. Silakan datang sesuai jadwal di bawah.",
  ditolak: "Pengajuan belum dapat disetujui. Silakan buat pengajuan baru dengan jadwal lain.",
  selesai: "Pemeriksaan selesai.",
  dibatalkan: "Reservasi ini dibatalkan.",
} as const;

export default async function DetailRiwayat({ params, searchParams }: Props) {
  await wajibIzin("reservasi:ajukan");
  const [{ id }, { ok, galat }] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();
  const r = await new ReservasiRepository(await createClient()).detailLengkap(id); // RLS: hanya milik sendiri
  if (!r) notFound();
  const rs = r.reservasi, d = rs.snapshot;
  const bisaBatal = rs.status === "menunggu" || rs.status === "disetujui";

  return (
    <>
      <Link href="/dashboard/pasien/riwayat" className="text-sm text-sage-700 underline underline-offset-4">Semua reservasi</Link>
      <PageHeader judul={rs.kode}><StatusBadge status={rs.status} /></PageHeader>
      <Flash ok={ok} galat={galat} />
      <p className="mb-6 rounded-2xl bg-sage-100 p-4 text-sage-900">{PESAN_STATUS[rs.status]}</p>

      <section className={kartu}>
        <dl className="divide-y divide-sage-100">
          <Baris label="Layanan">{rs.labelLayanan}{r.treatmentNama && ` · ${r.treatmentNama}`}</Baris>
          <Baris label="Jadwal">{r.jadwal && `${hariTanggal(r.jadwal.tanggal)}, ${rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai)}`}</Baris>
          <Baris label="Keluhan"><span className="whitespace-pre-line">{d.keluhan}</span></Baris>
          <Baris label="Riwayat penyakit"><span className="whitespace-pre-line">{d.riwayat_penyakit}</span></Baris>
          <Baris label="Riwayat alergi"><span className="whitespace-pre-line">{d.riwayat_alergi}</span></Baris>
          {rs.jenis === "treatment_aesthetic" && <Baris label="Riwayat treatment"><span className="whitespace-pre-line">{d.riwayat_treatment}</span></Baris>}
          <Baris label="Diajukan">{tanggalID(r.tglPengajuan)}</Baris>
          {rs.alasanPenolakan && <Baris label="Alasan penolakan">{rs.alasanPenolakan}</Baris>}
        </dl>
      </section>

      {bisaBatal && (
        <details className="mt-8 rounded-2xl border border-red-200 p-5">
          <summary className="cursor-pointer text-sm font-medium text-red-900">Batalkan reservasi ini</summary>
          <form action={batalkanReservasiAction} className="mt-4 space-y-3">
            <input type="hidden" name="id" value={rs.id} />
            <p className="text-sm text-sage-900">Jam Anda akan dilepas untuk pasien lain. Pembatalan tidak bisa dibatalkan kembali.</p>
            <Tombol varian="bahaya">Ya, batalkan reservasi</Tombol>
          </form>
        </details>
      )}
    </>
  );
}
