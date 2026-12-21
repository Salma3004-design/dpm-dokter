import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { validasiTreatmentAction } from "@/app/actions/dokter";
import { AreaTeks, Flash, PageHeader, Tombol, kartu } from "@/components/dashboard/ui";
import { UUID_RE } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Validasi treatment" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ galat?: string }> };

export default async function ValidasiTreatment({ params, searchParams }: Props) {
  await wajibIzin("treatment:validasi");
  const [{ id }, { galat }] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();
  const { data: t } = await (await createClient()).from("treatments")
    .select("id, nama_treatment, deskripsi, manfaat, indikasi, prosedur, perhatian").eq("id", id).maybeSingle();
  if (!t) notFound();

  return (
    <>
      <Link href="/dashboard/dokter/treatment" className="text-sm text-sage-700 underline underline-offset-4">Semua treatment</Link>
      <PageHeader judul={t.nama_treatment} deskripsi={t.deskripsi ?? undefined} />
      <Flash galat={galat} />
      <form action={validasiTreatmentAction} className={`${kartu} space-y-5`}>
        <input type="hidden" name="id" value={t.id} />
        <AreaTeks label="Manfaat" name="manfaat" rows={4} defaultValue={t.manfaat} />
        <AreaTeks label="Cocok untuk (indikasi)" name="indikasi" rows={4} defaultValue={t.indikasi} />
        <AreaTeks label="Prosedur" name="prosedur" rows={4} defaultValue={t.prosedur} />
        <AreaTeks label="Hal yang perlu diperhatikan (risiko, kontraindikasi, perawatan)" name="perhatian" rows={4} defaultValue={t.perhatian} />
        <p className="text-sm text-sage-700">Dengan menyimpan, Anda menyatakan informasi di atas sudah benar secara medis. Tanda &ldquo;divalidasi dokter&rdquo; tampil di halaman treatment website.</p>
        <Tombol>Simpan dan tandai tervalidasi</Tombol>
      </form>
    </>
  );
}
