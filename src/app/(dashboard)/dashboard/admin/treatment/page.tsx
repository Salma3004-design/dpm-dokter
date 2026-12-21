import type { Metadata } from "next";
import Link from "next/link";
import { Flash, Kosong, PageHeader, TautanTombol, tdCls, thCls } from "@/components/dashboard/ui";
import { rupiah } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Treatment" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function TreatmentAdmin({ searchParams }: Props) {
  await wajibIzin("treatment:kelola");
  const { ok, galat } = await searchParams;
  const db = await createClient();
  const [t, l] = await Promise.all([
    db.from("treatments").select("id, nama_treatment, service_id, harga, durasi_menit, is_active, validated_at").order("nama_treatment"),
    db.from("services").select("id, nama_layanan"),
  ]);
  const nama = new Map(((l.data ?? []) as { id: string; nama_layanan: string }[]).map((x) => [x.id, x.nama_layanan]));
  const daftar = (t.data ?? []) as { id: string; nama_treatment: string; service_id: string; harga: number | null; durasi_menit: number; is_active: boolean; validated_at: string | null }[];

  return (
    <>
      <PageHeader judul="Treatment" deskripsi="Daftar treatment beserta informasi lengkapnya untuk pengunjung website.">
        <TautanTombol href="/dashboard/admin/treatment/baru">Tambah treatment</TautanTombol>
      </PageHeader>
      <Flash ok={ok} galat={galat} />
      {daftar.length === 0 ? <Kosong>Belum ada treatment.</Kosong> : (
        <div className="overflow-x-auto rounded-2xl border border-sage-200 bg-white">
          <table className="w-full min-w-[44rem]">
            <thead className="bg-sage-100"><tr><th className={thCls}>Treatment</th><th className={thCls}>Layanan</th><th className={thCls}>Durasi</th><th className={thCls}>Harga</th><th className={thCls}>Status</th><th className={thCls}>Validasi dokter</th></tr></thead>
            <tbody className="divide-y divide-sage-100">
              {daftar.map((x) => (
                <tr key={x.id}>
                  <td className={tdCls}><Link href={`/dashboard/admin/treatment/${x.id}`} className="font-medium underline underline-offset-4">{x.nama_treatment}</Link></td>
                  <td className={tdCls}>{nama.get(x.service_id) ?? "—"}</td>
                  <td className={tdCls}>{x.durasi_menit} menit</td>
                  <td className={tdCls}>{x.harga != null ? rupiah(x.harga) : "—"}</td>
                  <td className={tdCls}>{x.is_active ? "Tampil" : <span className="text-stone-600">Disembunyikan</span>}</td>
                  <td className={tdCls}>{x.validated_at ? "Sudah" : <span className="text-amber-900">Belum</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
