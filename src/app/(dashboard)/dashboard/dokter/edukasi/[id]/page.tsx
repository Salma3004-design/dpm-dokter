import { UbahEdukasi } from "@/components/dashboard/EdukasiHalaman";
import { wajibIzin } from "@/lib/guard";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ galat?: string }> };

export default async function Halaman({ params, searchParams }: Props) {
  await wajibIzin("edukasi:kelola");
  const [{ id }, { galat }] = await Promise.all([params, searchParams]);
  return <UbahEdukasi peran="dokter" id={id} galat={galat} />;
}
