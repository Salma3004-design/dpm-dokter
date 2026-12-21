import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import FormDaftar from "@/components/auth/FormDaftar";

export const metadata: Metadata = { title: "Daftar" };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function DaftarPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <AuthShell judul="Daftar" pengantar="Buat akun pasien untuk memilih jadwal dan mengirim pengajuan reservasi.">
      <FormDaftar next={next} />
    </AuthShell>
  );
}
