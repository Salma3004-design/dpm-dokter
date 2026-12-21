import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hapusTreatmentAction } from "@/app/actions/master";
import FormTreatment, { type TreatmentForm } from "@/components/dashboard/FormTreatment";
import { Flash, PageHeader, Tombol } from "@/components/dashboard/ui";
import { UUID_RE } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ubah treatment" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ galat?: string }> };

export default async function TreatmentUbah({ params, searchParams }: Props) {
  await wajibIzin("treatment:kelola");
  const [{ id }, { galat }] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();
  const db = await createClient();
  const [t, l] = await Promise.all([db.from("treatments").select("*").eq("id", id).maybeSingle(), db.from("services").select("id, nama_layanan").order("created_at")]);
  if (!t.data) notFound();

  return (
    <>
      <PageHeader judul="Ubah treatment" />
      <Flash galat={galat} />
      <FormTreatment awal={t.data as TreatmentForm} layanan={(l.data ?? []) as { id: string; nama_layanan: string }[]} />
      <details className="mt-10 rounded-2xl border border-red-200 p-5">
        <summary className="cursor-pointer text-sm font-medium text-red-900">Hapus treatment ini</summary>
        <form action={hapusTreatmentAction} className="mt-4 space-y-3">
          <input type="hidden" name="id" value={id} />
          <p className="text-sm text-sage-900">Treatment yang sudah pernah dipakai reservasi tidak bisa dihapus. Hilangkan centang &ldquo;Tampilkan di website&rdquo; sebagai gantinya.</p>
          <Tombol varian="bahaya">Ya, hapus treatment</Tombol>
        </form>
      </details>
    </>
  );
}
