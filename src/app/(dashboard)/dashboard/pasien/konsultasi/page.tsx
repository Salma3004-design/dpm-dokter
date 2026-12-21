import type { Metadata } from "next";
import Link from "next/link";
import { mulaiKonsultasiAction } from "@/app/actions/pasien";
import { Flash, Isian, AreaTeks, Kosong, PageHeader, Tombol, kartu } from "@/components/dashboard/ui";
import { tanggalID } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { KonsultasiService } from "@/services/KonsultasiService";

export const metadata: Metadata = { title: "Konsultasi" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function KonsultasiPasien({ searchParams }: Props) {
  await wajibIzin("konsultasi:mulai");
  const { ok, galat } = await searchParams;
  const daftar = await new KonsultasiService(await createClient()).daftar();

  return (
    <>
      <PageHeader judul="Konsultasi" deskripsi="Tanyakan hal yang tidak mendesak kepada dokter lewat pesan." />
      <Flash ok={ok} galat={galat} />
      <p className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950">
        Konsultasi lewat pesan bukan untuk keadaan darurat. Jika Anda mengalami keluhan berat atau mendadak, segera ke fasilitas kesehatan terdekat.
      </p>

      <details className={`${kartu} mb-8`} open={daftar.length === 0}>
        <summary className="cursor-pointer font-medium text-sage-800">Mulai konsultasi baru</summary>
        <form action={mulaiKonsultasiAction} className="mt-5 space-y-4">
          <Isian label="Topik" name="topik" required hint="Contoh: Pertanyaan perawatan kulit setelah treatment" />
          <AreaTeks label="Pertanyaan Anda" name="pesan" rows={4} required />
          <Tombol>Kirim ke dokter</Tombol>
        </form>
      </details>

      {daftar.length === 0 ? <Kosong>Belum ada konsultasi.</Kosong> : (
        <ul className="divide-y divide-sage-200 rounded-2xl border border-sage-200 bg-white">
          {daftar.map((k) => (
            <li key={k.id}>
              <Link href={`/dashboard/pasien/konsultasi/${k.id}`} className="block p-4 hover:bg-sage-50">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-sage-900">{k.subject}</span>
                  <span className={`rounded-full px-3 py-1 text-xs ${k.status === "terbuka" ? "bg-sage-200" : "bg-stone-200"}`}>{k.status === "terbuka" ? "Terbuka" : "Selesai"}</span>
                </span>
                <span className="block text-sm text-sage-700">{tanggalID(k.waktuTerakhir)}</span>
                {k.pesanTerakhir && <span className="mt-1 line-clamp-1 block text-sm text-sage-800">{k.pesanTerakhir}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
