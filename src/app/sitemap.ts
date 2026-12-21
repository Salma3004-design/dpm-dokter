import type { MetadataRoute } from "next";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const situs = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const halaman: MetadataRoute.Sitemap = ["", "/dokter", "/layanan", "/treatment", "/edukasi", "/kontak", "/reservasi"]
    .map((p) => ({ url: `${situs}${p}` }));
  try {
    const repo = new KontenPublikRepository();
    const [treatment, edukasi] = await Promise.all([repo.getTreatments(), repo.getEdukasi()]);
    return [
      ...halaman,
      ...treatment.map((t) => ({ url: `${situs}/treatment/${t.id}` })),
      ...edukasi.map((a) => ({ url: `${situs}/edukasi/${a.slug}`, lastModified: a.published_at ?? undefined })),
    ];
  } catch {
    return halaman; // jika database tidak terjangkau, tetap sajikan halaman statis
  }
}
