import type { Metadata } from "next";
import Link from "next/link";
import { Kosong, PageHeader, StatusBadge, TautanTombol, tdCls, thCls } from "@/components/dashboard/ui";
import { hariTanggal, rentangJam, tanggalID } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";

export const metadata: Metadata = { title: "Riwayat Reservasi" };

export default async function RiwayatPasien() {
  await wajibIzin("reservasi:ajukan");
  const daftar = await new ReservasiRepository(await createClient()).daftarLengkap({ batas: 100 });
  return (
    <>
      <PageHeader judul="Riwayat Reservasi" deskripsi="Semua pengajuan Anda beserta statusnya.">
        <TautanTombol href="/dashboard/pasien/reservasi/periksa-umum">Reservasi baru</TautanTombol>
      </PageHeader>
      {daftar.length === 0 ? <Kosong>Anda belum pernah membuat reservasi.</Kosong> : (
        <div className="overflow-x-auto rounded-2xl border border-sage-200 bg-white">
          <table className="w-full min-w-[38rem]">
            <thead className="bg-sage-100"><tr>
              <th className={thCls}>Kode</th><th className={thCls}>Layanan</th><th className={thCls}>Jadwal</th><th className={thCls}>Diajukan</th><th className={thCls}>Status</th>
            </tr></thead>
            <tbody className="divide-y divide-sage-100">
              {daftar.map((r) => (
                <tr key={r.reservasi.id} className="hover:bg-sage-50">
                  <td className={tdCls}><Link href={`/dashboard/pasien/riwayat/${r.reservasi.id}`} className="font-medium underline underline-offset-4">{r.reservasi.kode}</Link></td>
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
