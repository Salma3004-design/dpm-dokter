import type { Metadata } from "next";
import { simpanLayananAction } from "@/app/actions/master";
import { AreaTeks, Centang, Flash, Isian, PageHeader, Tombol, kartu } from "@/components/dashboard/ui";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Layanan" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };
type Layanan = { id: string; nama_layanan: string; deskripsi: string | null; is_active: boolean };

export default async function LayananAdmin({ searchParams }: Props) {
  await wajibIzin("layanan:kelola");
  const { ok, galat } = await searchParams;
  const { data } = await (await createClient()).from("services").select("id, nama_layanan, deskripsi, is_active").order("created_at");
  const daftar = (data ?? []) as Layanan[];

  return (
    <>
      <PageHeader judul="Layanan" deskripsi="Jenis layanan yang tampil di website. Layanan yang dinonaktifkan disembunyikan dari pengunjung." />
      <Flash ok={ok} galat={galat} />

      <ul className="space-y-3">
        {daftar.map((l) => (
          <li key={l.id}>
            <details className={kartu}>
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                <span className="font-display text-xl text-sage-800">{l.nama_layanan}</span>
                <span className={`rounded-full px-3 py-1 text-xs ${l.is_active ? "bg-sage-200" : "bg-stone-200"}`}>{l.is_active ? "Aktif" : "Nonaktif"}</span>
              </summary>
              <form action={simpanLayananAction} className="mt-5 space-y-4">
                <input type="hidden" name="id" value={l.id} />
                <Isian label="Nama layanan" name="nama" required defaultValue={l.nama_layanan} />
                <AreaTeks label="Deskripsi" name="deskripsi" rows={3} defaultValue={l.deskripsi} />
                <Centang label="Tampilkan di website" name="aktif" defaultChecked={l.is_active} />
                <Tombol>Simpan perubahan</Tombol>
              </form>
            </details>
          </li>
        ))}
      </ul>

      <details className={`${kartu} mt-8`}>
        <summary className="cursor-pointer font-medium text-sage-800">Tambah layanan</summary>
        <form action={simpanLayananAction} className="mt-5 space-y-4">
          <Isian label="Nama layanan" name="nama" required />
          <AreaTeks label="Deskripsi" name="deskripsi" rows={3} />
          <Centang label="Tampilkan di website" name="aktif" defaultChecked />
          <Tombol>Tambah layanan</Tombol>
        </form>
      </details>
    </>
  );
}
