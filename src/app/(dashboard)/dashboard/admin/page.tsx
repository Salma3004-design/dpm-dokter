import type { Metadata } from "next";
import Link from "next/link";
import { Kosong, PageHeader, StatusBadge, TautanTombol, kartu } from "@/components/dashboard/ui";
import { hariTanggal, rentangJam } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";

export const metadata: Metadata = { title: "Dashboard Admin" };

export default async function RingkasanAdmin() {
  const admin = await wajibIzin("reservasi:ringkasan");
  const repo = new ReservasiRepository(await createClient());
  const [hitung, menunggu] = await Promise.all([repo.hitungRingkasan(), repo.daftarLengkap({ status: "menunggu", batas: 6 })]);
  const n = (k: string) => hitung[k] ?? 0;
  const statistik: [string, number, string][] = [
    ["Menunggu: Periksa Umum", n("periksa_umum:menunggu"), "/dashboard/admin/reservasi?jenis=periksa_umum&status=menunggu"],
    ["Menunggu: Treatment Aesthetic", n("treatment_aesthetic:menunggu"), "/dashboard/admin/reservasi?jenis=treatment_aesthetic&status=menunggu"],
    ["Disetujui", n("periksa_umum:disetujui") + n("treatment_aesthetic:disetujui"), "/dashboard/admin/reservasi?status=disetujui"],
    ["Ditolak", n("periksa_umum:ditolak") + n("treatment_aesthetic:ditolak"), "/dashboard/admin/reservasi?status=ditolak"],
  ];

  return (
    <>
      <PageHeader judul={`Halo, ${admin.name}`} deskripsi="Ringkasan reservasi dan pekerjaan yang perlu diproses.">
        <TautanTombol href="/dashboard/admin/reservasi/baru">Daftarkan pasien</TautanTombol>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statistik.map(([label, jumlah, href]) => (
          <Link key={label} href={href} className={`${kartu} transition-colors hover:border-sage-400`}>
            <p className="text-sm text-sage-700">{label}</p>
            <p className="mt-2 font-display text-4xl text-sage-800">{jumlah}</p>
          </Link>
        ))}
      </div>

      <h2 className="mb-4 mt-12 text-2xl text-sage-800">Perlu diproses</h2>
      {menunggu.length === 0 ? <Kosong>Tidak ada pengajuan yang menunggu. Semua sudah diproses.</Kosong> : (
        <ul className="divide-y divide-sage-200 rounded-2xl border border-sage-200 bg-white">
          {menunggu.map((r) => (
            <li key={r.reservasi.id}>
              <Link href={`/dashboard/admin/reservasi/${r.reservasi.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-sage-50">
                <span>
                  <span className="font-medium text-sage-900">{r.pasien.nama}</span>
                  <span className="block text-sm text-sage-700">
                    {r.reservasi.labelLayanan}{r.treatmentNama ? ` · ${r.treatmentNama}` : ""}
                    {r.jadwal && ` · ${hariTanggal(r.jadwal.tanggal)}, ${rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai)}`}
                  </span>
                </span>
                <StatusBadge status={r.reservasi.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
