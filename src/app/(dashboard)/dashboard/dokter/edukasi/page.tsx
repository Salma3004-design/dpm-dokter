import { DaftarEdukasi } from "@/components/dashboard/EdukasiHalaman";
import { wajibIzin } from "@/lib/guard";

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function Halaman({ searchParams }: Props) {
  await wajibIzin("edukasi:kelola");
  const { ok, galat } = await searchParams;
  return <DaftarEdukasi peran="dokter" ok={ok} galat={galat} />;
}
