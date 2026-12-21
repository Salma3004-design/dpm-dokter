import type { Metadata } from "next";
import Link from "next/link";
import { Flash, Kosong, PageHeader, tdCls, thCls } from "@/components/dashboard/ui";
import { tanggalID } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Informasi Treatment" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function TreatmentDokter({ searchParams }: Props) {
  await wajibIzin("treatment:validasi");
  const { ok, galat } = await searchParams;
  const { data } = await (await createClient()).from("treatments")
    .select("id, nama_treatment, is_active, validated_at").order("nama_treatment");
  const daftar = (data ?? []) as { id: string; nama_treatment: string; is_active: boolean; validated_at: string | null }[];

  return (
    <>
      <PageHeader judul="Informasi Treatment" deskripsi="Periksa dan lengkapi informasi medis tiap treatment. Setelah Anda simpan, informasi ditandai tervalidasi dokter di website." />
      <Flash ok={ok} galat={galat} />
      {daftar.length === 0 ? <Kosong>Belum ada treatment. Admin dapat menambahkannya.</Kosong> : (
        <div className="overflow-x-auto rounded-2xl border border-sage-200 bg-white">
          <table className="w-full min-w-[32rem]">
            <thead className="bg-sage-100"><tr><th className={thCls}>Treatment</th><th className={thCls}>Status validasi</th></tr></thead>
            <tbody className="divide-y divide-sage-100">
              {daftar.map((t) => (
                <tr key={t.id}>
                  <td className={tdCls}><Link href={`/dashboard/dokter/treatment/${t.id}`} className="font-medium underline underline-offset-4">{t.nama_treatment}</Link>{!t.is_active && <span className="block text-stone-600">Disembunyikan dari website</span>}</td>
                  <td className={tdCls}>{t.validated_at ? <span className="rounded-full bg-sage-200 px-3 py-1 text-xs">Tervalidasi {tanggalID(t.validated_at)}</span> : <span className="rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900">Belum divalidasi</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
