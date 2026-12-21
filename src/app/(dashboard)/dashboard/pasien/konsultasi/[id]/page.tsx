import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { kirimPesanPasienAction } from "@/app/actions/pasien";
import Percakapan from "@/components/dashboard/Percakapan";
import { Flash, PageHeader } from "@/components/dashboard/ui";
import { UUID_RE } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { KonsultasiService } from "@/services/KonsultasiService";

export const metadata: Metadata = { title: "Percakapan" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function PercakapanPasien({ params, searchParams }: Props) {
  const pasien = await wajibIzin("konsultasi:mulai");
  const [{ id }, { ok, galat }] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();
  const k = await new KonsultasiService(await createClient()).detail(id);
  if (!k) notFound();

  return (
    <>
      <Link href="/dashboard/pasien/konsultasi" className="text-sm text-sage-700 underline underline-offset-4">Semua konsultasi</Link>
      <PageHeader judul={k.subject} deskripsi={`Dengan ${k.dokterNama}${k.status === "terbuka" ? "" : " · konsultasi sudah ditutup"}`} />
      <Flash ok={ok} galat={galat} />
      <Percakapan k={k} sayaId={pasien.id} aksiKirim={kirimPesanPasienAction} />
    </>
  );
}
