import type { Metadata } from "next";
import Link from "next/link";
import { Kosong, PageHeader, StatusBadge, TautanTombol, kartu } from "@/components/dashboard/ui";
import { hariIniWIB, hariTanggal, rentangJam } from "@/lib/format";
import { wajibRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";

export const metadata: Metadata = { title: "Dashboard Pasien" };

export default async function DashboardPasien() {
  const pasien = await wajibRole("pasien");
  const db = await createClient();
  const [semua, belumDibaca] = await Promise.all([
    new ReservasiRepository(db).daftarLengkap({ batas: 50 }),
    db.from("notifications").select("id", { count: "exact", head: true }).eq("is_read", false),
  ]);
  const hariIni = hariIniWIB();
  const berikutnya = semua
    .filter((r) => r.reservasi.status === "disetujui" && r.jadwal && r.jadwal.tanggal >= hariIni)
    .sort((a, b) => `${a.jadwal!.tanggal}${a.jadwal!.jam_mulai}`.localeCompare(`${b.jadwal!.tanggal}${b.jadwal!.jam_mulai}`))[0];
  const menunggu = semua.filter((r) => r.reservasi.status === "menunggu").length;
  const terbaru = semua.slice(0, 3);

  return (
    <>
      <PageHeader judul={`Halo, ${pasien.name}`} deskripsi="Pantau reservasi, notifikasi, dan konsultasi Anda di sini." />

      <section className={kartu}>
        <h2 className="text-xl text-sage-800">Jadwal Anda berikutnya</h2>
        {berikutnya ? (
          <Link href={`/dashboard/pasien/riwayat/${berikutnya.reservasi.id}`} className="mt-3 block">
            <p className="font-display text-2xl text-sage-800">{hariTanggal(berikutnya.jadwal!.tanggal)}, {rentangJam(berikutnya.jadwal!.jam_mulai, berikutnya.jadwal!.jam_selesai)}</p>
            <p className="text-sage-700">{berikutnya.reservasi.labelLayanan}{berikutnya.treatmentNama ? ` · ${berikutnya.treatmentNama}` : ""}</p>
          </Link>
        ) : (
          <p className="mt-2 text-sage-700">
            {menunggu > 0 ? `Anda punya ${menunggu} pengajuan yang menunggu konfirmasi admin.` : "Belum ada jadwal yang disetujui."}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <TautanTombol href="/dashboard/pasien/reservasi/periksa-umum">Reservasi Periksa Umum</TautanTombol>
          <TautanTombol href="/dashboard/pasien/reservasi/treatment" varian="garis">Reservasi Treatment</TautanTombol>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link href="/dashboard/pasien/notifikasi" className={`${kartu} transition-colors hover:border-sage-400`}>
          <p className="text-sm text-sage-700">Notifikasi belum dibaca</p>
          <p className="mt-2 font-display text-4xl text-sage-800">{belumDibaca.count ?? 0}</p>
        </Link>
        <Link href="/dashboard/pasien/konsultasi" className={`${kartu} transition-colors hover:border-sage-400`}>
          <p className="text-sm text-sage-700">Konsultasi dengan dokter</p>
          <p className="mt-2 text-sage-800">Tanyakan hal yang tidak mendesak lewat pesan.</p>
        </Link>
      </div>

      <h2 className="mb-4 mt-10 text-2xl text-sage-800">Reservasi terbaru</h2>
      {terbaru.length === 0 ? <Kosong>Anda belum pernah membuat reservasi.</Kosong> : (
        <ul className="divide-y divide-sage-200 rounded-2xl border border-sage-200 bg-white">
          {terbaru.map((r) => (
            <li key={r.reservasi.id}>
              <Link href={`/dashboard/pasien/riwayat/${r.reservasi.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-sage-50">
                <span>
                  <span className="font-medium text-sage-900">{r.reservasi.labelLayanan}{r.treatmentNama ? ` · ${r.treatmentNama}` : ""}</span>
                  {r.jadwal && <span className="block text-sm text-sage-700">{hariTanggal(r.jadwal.tanggal)}, {rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai)}</span>}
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
