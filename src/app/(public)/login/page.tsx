import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import FormMasuk from "@/components/auth/FormMasuk";

export const metadata: Metadata = { title: "Masuk" };

type Props = { searchParams: Promise<{ next?: string; pesan?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, pesan } = await searchParams;
  const info =
    pesan === "nonaktif" ? "Akun Anda tidak aktif. Silakan hubungi praktik."
    : next ? "Silakan masuk untuk melanjutkan." : undefined;
  return (
    <AuthShell judul="Masuk" pengantar="Masuk untuk membuat reservasi dan memantau statusnya.">
      <FormMasuk next={next} info={info} />
    </AuthShell>
  );
}
