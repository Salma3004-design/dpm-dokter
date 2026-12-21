import type { Metadata } from "next";
import Link from "next/link";
import { Kosong, PageHeader, kartu } from "@/components/dashboard/ui";
import { hariIniWIB, hariTanggal, rentangJam } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";
import { KonsultasiService } from "@/services/KonsultasiService";

export const metadata: Metadata = { title: "Dashboard Dokter" };

export default async function RingkasanDokter() {
  const dokter = await wajibIzin("reservasi:ringkasan");
  const db = await createClient();
  const repo = new ReservasiRepository(db);
  const [hitung, disetujui, konsultasi] = await Promise.all([
    repo.hitungRingkasan(), repo.daftarLengkap({ status: "disetujui", batas: 200 }), new KonsultasiService(db).daftar(),
  ]);
  const jumlah = (status: string) => Object.entries(hitung).filter(([k]) => k.endsWith(`:${status}`)).reduce((a, [, v]) => a + v, 0);
  const hariIni = hariIniWIB();
  const berikutnya = disetujui
    .filter((r) => r.jadwal && r.jadwal.tanggal >= hariIni)
    .sort((a, b) => `${a.jadwal!.tanggal}${a.jadwal!.jam_mulai}`.localeCompare(`${b.jadwal!.tanggal}${b.jadwal!.jam_mulai}`))
    .slice(0, 6);
  const terbuka = konsultasi.filter((k) => k.status === "terbuka").length;

  const kartuAngka: [string, number, string, string?][] = [
    ["Menunggu persetujuan admin", jumlah("menunggu"), "", "Hanya jumlah. Detail diproses admin."],
    ["Disetujui", jumlah("disetujui"), "/dashboard/dokter/pasien?status=disetujui"],
    ["Selesai", jumlah("selesai"), "/dashboard/dokter/pasien?status=selesai"],
    ["Konsultasi terbuka", terbuka, "/dashboard/dokter/konsultasi"],
  ];

  return (
    <>
      <PageHeader judul={`Selamat datang, ${dokter.name}`} deskripsi="Ringkasan pasien dan konsultasi Anda." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kartuAngka.map(([label, angka, href, catatan]) => {
          const isi = (
            <>
              <p className="text-sm text-sage-700">{label}</p>
              <p className="mt-2 font-display text-4xl text-sage-800">{angka}</p>
              {catatan && <p className="mt-1 text-xs text-sage-700">{catatan}</p>}
            </>
          );
          return href
            ? <Link key={label} href={href} className={`${kartu} transition-colors hover:border-sage-400`}>{isi}</Link>
            : <div key={label} className={kartu}>{isi}</div>;
        })}
      </div>

      <h2 className="mb-4 mt-12 text-2xl text-sage-800">Pasien berikutnya</h2>
      {berikutnya.length === 0 ? <Kosong>Belum ada jadwal pasien yang disetujui untuk hari ini dan seterusnya.</Kosong> : (
        <ul className="divide-y divide-sage-200 rounded-2xl border border-sage-200 bg-white">
          {berikutnya.map((r) => (
            <li key={r.reservasi.id}>
              <Link href={`/dashboard/dokter/pasien/${r.reservasi.id}`} className="block p-4 hover:bg-sage-50">
                <span className="font-medium text-sage-900">{r.pasien.nama}</span>
                <span className="block text-sm text-sage-700">
                  {hariTanggal(r.jadwal!.tanggal)}, {rentangJam(r.jadwal!.jam_mulai, r.jadwal!.jam_selesai)} · {r.reservasi.labelLayanan}
                  {r.treatmentNama ? ` · ${r.treatmentNama}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
