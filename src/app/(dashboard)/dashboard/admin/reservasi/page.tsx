import type { Metadata } from "next";
import Link from "next/link";
import { Chip, Kosong, LABEL_STATUS, PageHeader, StatusBadge, TautanTombol, tdCls, thCls } from "@/components/dashboard/ui";
import type { JenisPendaftaran, StatusReservasi } from "@/domain/enums";
import { hariTanggal, rentangJam, tanggalID } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";

export const metadata: Metadata = { title: "Reservasi" };

type Props = { searchParams: Promise<{ jenis?: string; status?: string }> };
const JENIS: [JenisPendaftaran, string][] = [["periksa_umum", "Periksa Umum"], ["treatment_aesthetic", "Treatment Aesthetic"]];
const STATUS = Object.keys(LABEL_STATUS) as StatusReservasi[];

export default async function DaftarReservasi({ searchParams }: Props) {
  await wajibIzin("reservasi:proses");
  const sp = await searchParams;
  const jenis = JENIS.find(([k]) => k === sp.jenis)?.[0];
  const status = STATUS.find((k) => k === sp.status);
  const daftar = await new ReservasiRepository(await createClient()).daftarLengkap({ jenis, status, batas: 100 });
  const href = (j?: string, s?: string) => `/dashboard/admin/reservasi?${new URLSearchParams({ ...(j ? { jenis: j } : {}), ...(s ? { status: s } : {}) })}`;

  return (
    <>
      <PageHeader judul="Reservasi" deskripsi="Setujui atau tolak pengajuan pasien, lalu kirim konfirmasi lewat WhatsApp.">
        <TautanTombol href="/dashboard/admin/reservasi/baru">Daftarkan pasien</TautanTombol>
      </PageHeader>

      <div className="mb-3 flex flex-wrap gap-2" aria-label="Filter jenis">
        <Chip href={href(undefined, status)} aktif={!jenis}>Semua jenis</Chip>
        {JENIS.map(([k, l]) => <Chip key={k} href={href(k, status)} aktif={jenis === k}>{l}</Chip>)}
      </div>
      <div className="mb-6 flex flex-wrap gap-2" aria-label="Filter status">
        <Chip href={href(jenis, undefined)} aktif={!status}>Semua status</Chip>
        {STATUS.map((k) => <Chip key={k} href={href(jenis, k)} aktif={status === k}>{LABEL_STATUS[k]}</Chip>)}
      </div>

      {daftar.length === 0 ? <Kosong>Tidak ada reservasi untuk filter ini.</Kosong> : (
        <div className="overflow-x-auto rounded-2xl border border-sage-200 bg-white">
          <table className="w-full min-w-[46rem]">
            <thead className="bg-sage-100"><tr>
              <th className={thCls}>Kode</th><th className={thCls}>Pasien</th><th className={thCls}>Layanan</th>
              <th className={thCls}>Jadwal</th><th className={thCls}>Diajukan</th><th className={thCls}>Status</th>
            </tr></thead>
            <tbody className="divide-y divide-sage-100">
              {daftar.map((r) => (
                <tr key={r.reservasi.id} className="hover:bg-sage-50">
                  <td className={tdCls}><Link href={`/dashboard/admin/reservasi/${r.reservasi.id}`} className="font-medium underline underline-offset-4">{r.reservasi.kode}</Link></td>
                  <td className={tdCls}>{r.pasien.nama}</td>
                  <td className={tdCls}>{r.reservasi.labelLayanan}{r.treatmentNama && <span className="block text-sage-700">{r.treatmentNama}</span>}</td>
                  <td className={tdCls}>{r.jadwal ? <>{hariTanggal(r.jadwal.tanggal)}<span className="block text-sage-700">{rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai)}</span></> : "—"}</td>
                  <td className={tdCls}>{tanggalID(r.tglPengajuan)}</td>
                  <td className={tdCls}><StatusBadge status={r.reservasi.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
