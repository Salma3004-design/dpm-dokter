import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui";
import { paragraf, ringkas, tanggalID } from "@/lib/format";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await new KontenPublikRepository().getEdukasiBySlug((await params).slug);
  if (!a) return { title: "Edukasi" };
  return { title: a.judul, description: ringkas(a.isi_artikel, 150) || `Edukasi kesehatan: ${a.judul}` };
}

export default async function EdukasiDetailPage({ params }: Props) {
  const a = await new KontenPublikRepository().getEdukasiBySlug((await params).slug);
  if (!a) notFound();
  const keterangan = paragraf(a.isi_artikel);

  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container className="max-w-3xl">
          <Link href="/edukasi" className="text-sm text-sage-800 underline underline-offset-4 hover:text-sage-900">Semua edukasi</Link>
          <h1 className="mt-4 text-4xl sm:text-5xl">{a.judul}</h1>
          <p className="mt-4 text-sage-800">
            {a.penulis_nama && <>Oleh {a.penulis_nama}. </>}
            {a.published_at && tanggalID(a.published_at)}
          </p>
        </Container>
      </section>

      <article className="py-14 md:py-20">
        <Container className="max-w-3xl">
          <div className="space-y-10">
            {a.foto.map((f, i) => (
              <figure key={f.url}>
                {/* Foto ditampilkan utuh (tidak dipotong) agar teks pada infografis tetap terbaca */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.caption ?? `${a.judul}, foto ${i + 1}`} loading={i === 0 ? "eager" : "lazy"}
                  className="mx-auto h-auto max-h-[90vh] w-auto max-w-full rounded-2xl" />
                {f.caption && <figcaption className="mt-3 text-center text-sage-700">{f.caption}</figcaption>}
              </figure>
            ))}
          </div>

          {keterangan.length > 0 && (
            <div className="mt-12 space-y-5 text-lg leading-relaxed text-sage-900">
              {keterangan.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          )}
          <p className="mt-12 rounded-2xl bg-sage-100 p-5 text-sm text-sage-800">
            Informasi ini bersifat edukatif dan tidak menggantikan pemeriksaan atau saran langsung dari dokter.
          </p>
        </Container>
      </article>
    </>
  );
}
