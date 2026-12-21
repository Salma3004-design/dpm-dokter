import type { Metadata } from "next";
import Link from "next/link";
import { Chip, Kosong, PageHeader, StatusBadge, tdCls, thCls } from "@/components/dashboard/ui";
import type { StatusReservasi } from "@/domain/enums";
import { hariTanggal, rentangJam, umur } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";

export const metadata: Metadata = { title: "Pasien" };

type Props = { searchParams: Promise<{ status?: string }> };

export default async function PasienDokter({ searchParams }: Props) {
  await wajibIzin("reservasi:detail-disetujui");
  const { status } = await searchParams;
  const pilih: StatusReservasi[] = status === "disetujui" ? ["disetujui"] : status === "selesai" ? ["selesai"] : ["disetujui", "selesai"];
  const daftar = (await new ReservasiRepository(await createClient()).daftarLengkap({ status: pilih, batas: 200 }))
    .sort((a, b) => {
      // Yang akan datang dulu (terdekat di atas), lalu yang selesai (terbaru di atas)
      const ka = `${a.reservasi.status === "disetujui" ? "0" : "1"}${a.jadwal?.tanggal ?? ""}${a.jadwal?.jam_mulai ?? ""}`;
      const kb = `${b.reservasi.status === "disetujui" ? "0" : "1"}${b.jadwal?.tanggal ?? ""}${b.jadwal?.jam_mulai ?? ""}`;
      return a.reservasi.status === "selesai" && b.reservasi.status === "selesai" ? kb.localeCompare(ka) : ka.localeCompare(kb);
    });

  return (
    <>
      <PageHeader judul="Pasien" deskripsi="Hanya pasien yang reservasinya sudah disetujui admin." />
      <div className="mb-6 flex flex-wrap gap-2">
        <Chip href="/dashboard/dokter/pasien" aktif={!status}>Semua</Chip>
        <Chip href="/dashboard/dokter/pasien?status=disetujui" aktif={status === "disetujui"}>Disetujui</Chip>
        <Chip href="/dashboard/dokter/pasien?status=selesai" aktif={status === "selesai"}>Selesai</Chip>
      </div>
      {daftar.length === 0 ? <Kosong>Belum ada pasien pada kategori ini.</Kosong> : (
        <div className="overflow-x-auto rounded-2xl border border-sage-200 bg-white">
          <table className="w-full min-w-[40rem]">
            <thead className="bg-sage-100"><tr>
              <th className={thCls}>Pasien</th><th className={thCls}>Layanan</th><th className={thCls}>Jadwal</th><th className={thCls}>Status</th>
            </tr></thead>
            <tbody className="divide-y divide-sage-100">
              {daftar.map((r) => {
                const u = umur(r.pasien.tanggalLahir);
                return (
                  <tr key={r.reservasi.id} className="hover:bg-sage-50">
                    <td className={tdCls}>
                      <Link href={`/dashboard/dokter/pasien/${r.reservasi.id}`} className="font-medium underline underline-offset-4">{r.pasien.nama}</Link>
                      {u != null && <span className="block text-sage-700">{u} tahun</span>}
                    </td>
                    <td className={tdCls}>{r.reservasi.labelLayanan}{r.treatmentNama && <span className="block text-sage-700">{r.treatmentNama}</span>}</td>
                    <td className={tdCls}>{r.jadwal ? <>{hariTanggal(r.jadwal.tanggal)}<span className="block text-sage-700">{rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai)}</span></> : "—"}</td>
                    <td className={tdCls}><StatusBadge status={r.reservasi.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
