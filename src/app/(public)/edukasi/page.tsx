import type { Metadata } from "next";
import Link from "next/link";
import { Container, EmptyState } from "@/components/ui";
import { ringkas, tanggalID } from "@/lib/format";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const metadata: Metadata = { title: "Edukasi kesehatan" };

export default async function EdukasiPage() {
  const daftar = await new KontenPublikRepository().getEdukasi();
  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container>
          <h1 className="text-4xl sm:text-5xl">Edukasi kesehatan</h1>
          <p className="mt-3 max-w-xl text-lg text-sage-800">Informasi kesehatan dari dokter dalam bentuk foto dan infografis.</p>
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container>
          {daftar.length === 0 ? <EmptyState>Edukasi akan segera tersedia.</EmptyState> : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {daftar.map((a) => (
                <Link key={a.id} href={`/edukasi/${a.slug}`} className="group block overflow-hidden rounded-2xl border border-sage-200 bg-white transition-shadow hover:shadow-lg">
                  {a.gambar
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={a.gambar_thumb ?? a.gambar} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover" />
                    : <div className="aspect-[4/5] w-full bg-sage-100" />}
                  <div className="p-5">
                    <h2 className="text-xl text-sage-800 group-hover:underline">{a.judul}</h2>
                    {a.isi_artikel && <p className="mt-1 line-clamp-2 text-sage-700">{ringkas(a.isi_artikel, 120)}</p>}
                    {a.published_at && <p className="mt-2 text-sm text-sage-700">{tanggalID(a.published_at)}</p>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
