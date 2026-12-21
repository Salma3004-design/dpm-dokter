import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getPengguna } from "@/lib/auth";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

// Konten diambil dari database dan status login; selalu dibuat ulang per permintaan.
export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, pengguna] = await Promise.all([new KontenPublikRepository().getSettings(), getPengguna()]);
  return (
    <>
      <SiteHeader
        nama={settings.nama_praktik ?? "DPM dr. Trika Rahmawati"}
        pengguna={pengguna ? { nama: pengguna.name, dashboardPath: pengguna.dashboardPath } : null}
      />
      <main>{children}</main>
      <SiteFooter settings={settings} />
    </>
  );
}
