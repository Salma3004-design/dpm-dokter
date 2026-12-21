import { BuatEdukasi } from "@/components/dashboard/EdukasiHalaman";
import { wajibIzin } from "@/lib/guard";

export default async function Halaman() {
  await wajibIzin("edukasi:kelola");
  return <BuatEdukasi peran="dokter" />;
}
