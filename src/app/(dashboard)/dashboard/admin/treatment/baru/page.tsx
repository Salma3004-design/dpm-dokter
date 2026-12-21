import type { Metadata } from "next";
import FormTreatment from "@/components/dashboard/FormTreatment";
import { Flash, PageHeader } from "@/components/dashboard/ui";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tambah treatment" };

type Props = { searchParams: Promise<{ galat?: string }> };

export default async function TreatmentBaru({ searchParams }: Props) {
  await wajibIzin("treatment:kelola");
  const { galat } = await searchParams;
  const { data } = await (await createClient()).from("services").select("id, nama_layanan").order("created_at");
  return (
    <>
      <PageHeader judul="Tambah treatment" />
      <Flash galat={galat} />
      <FormTreatment layanan={(data ?? []) as { id: string; nama_layanan: string }[]} />
    </>
  );
}
