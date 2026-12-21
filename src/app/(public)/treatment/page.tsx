import type { Metadata } from "next";
import Link from "next/link";
import { Container, EmptyState } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const metadata: Metadata = { title: "Treatment" };

export default async function TreatmentPage() {
  const treatments = await new KontenPublikRepository().getTreatments();
  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container>
          <h1 className="text-4xl sm:text-5xl">Treatment</h1>
          <p className="mt-3 max-w-xl text-lg text-sage-800">Pelajari manfaat, prosedur, dan hal yang perlu diperhatikan sebelum memilih treatment.</p>
        </Container>
      </section>
      <section className="py-14 md:py-20">
        <Container>
          {treatments.length === 0 ? (
            <EmptyState>Daftar treatment belum tersedia. Hubungi praktik lewat WhatsApp untuk informasi terbaru.</EmptyState>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {treatments.map((t) => (
                <Link key={t.id} href={`/treatment/${t.id}`}
                  className="flex flex-col rounded-2xl border border-sage-200 bg-white p-6 transition-colors hover:border-sage-400">
                  {t.gambar && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.gambar} alt="" loading="lazy" className="mb-4 h-40 w-full rounded-xl object-cover" />
                  )}
                  <h2 className="text-xl text-sage-800">{t.nama_treatment}</h2>
                  <p className="mt-2 line-clamp-3 flex-1 text-sage-700">{t.deskripsi}</p>
                  <p className="mt-4 text-sm font-medium text-sage-800">{t.durasi_menit} menit{t.harga != null && <> · Mulai {rupiah(t.harga)}</>}</p>
                </Link>
              ))}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
