import type { Metadata } from "next";
import Link from "next/link";
import { Kosong, PageHeader } from "@/components/dashboard/ui";
import { tanggalID } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { KonsultasiService } from "@/services/KonsultasiService";

export const metadata: Metadata = { title: "Konsultasi" };

export default async function KonsultasiDokter() {
  await wajibIzin("konsultasi:balas");
  const daftar = await new KonsultasiService(await createClient()).daftar();
  return (
    <>
      <PageHeader judul="Konsultasi" deskripsi="Pertanyaan dari pasien. Balas lewat halaman percakapan." />
      {daftar.length === 0 ? <Kosong>Belum ada konsultasi dari pasien.</Kosong> : (
        <ul className="divide-y divide-sage-200 rounded-2xl border border-sage-200 bg-white">
          {daftar.map((k) => (
            <li key={k.id}>
              <Link href={`/dashboard/dokter/konsultasi/${k.id}`} className="block p-4 hover:bg-sage-50">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-sage-900">{k.subject}</span>
                  <span className={`rounded-full px-3 py-1 text-xs ${k.status === "terbuka" ? "bg-sage-200" : "bg-stone-200"}`}>{k.status === "terbuka" ? "Terbuka" : "Selesai"}</span>
                </span>
                <span className="block text-sm text-sage-700">{k.pasienNama} · {tanggalID(k.waktuTerakhir)}</span>
                {k.pesanTerakhir && <span className="mt-1 line-clamp-1 block text-sm text-sage-800">{k.pesanTerakhir}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
