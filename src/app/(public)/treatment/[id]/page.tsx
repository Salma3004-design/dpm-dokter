import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Container } from "@/components/ui";
import { paragraf, rupiah, tanggalID, UUID_RE } from "@/lib/format";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

type Props = { params: Promise<{ id: string }> };

async function muat(id: string) {
  if (!UUID_RE.test(id)) return null;
  return new KontenPublikRepository().getTreatment(id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await muat((await params).id);
  return { title: t?.nama_treatment ?? "Treatment" };
}

export default async function DetailTreatmentPage({ params }: Props) {
  const t = await muat((await params).id);
  if (!t) notFound();

  const bagian: [string, string | null][] = [
    ["Manfaat", t.manfaat], ["Cocok untuk", t.indikasi], ["Prosedur", t.prosedur],
  ];

  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container>
          <Link href="/treatment" className="text-sm text-sage-800 underline underline-offset-4 hover:text-sage-900">Semua treatment</Link>
          <h1 className="mt-4 text-4xl sm:text-5xl">{t.nama_treatment}</h1>
          <p className="mt-3 text-lg text-sage-800">Lama kunjungan sekitar {t.durasi_menit} menit{t.harga != null && <> · Mulai {rupiah(t.harga)}</>}</p>
          {t.validated_at && (
            <p className="mt-4 inline-block rounded-full bg-sage-50 px-4 py-1.5 text-sm font-medium text-sage-800">
              Informasi medis divalidasi dokter · {tanggalID(t.validated_at)}
            </p>
          )}
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container className="max-w-3xl space-y-10">
          {t.gambar && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.gambar} alt={t.nama_treatment} className="max-h-96 w-full rounded-2xl object-cover" />
          )}
          {paragraf(t.deskripsi).length > 0 && (
            <div className="space-y-4 text-lg leading-relaxed text-sage-800">
              {paragraf(t.deskripsi).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          )}
          {bagian.filter(([, isi]) => paragraf(isi).length > 0).map(([judul, isi]) => (
            <div key={judul}>
              <h2 className="text-2xl text-sage-800">{judul}</h2>
              <div className="mt-3 space-y-3 text-lg leading-relaxed text-sage-800">
                {paragraf(isi).map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </div>
          ))}
          {paragraf(t.perhatian).length > 0 && (
            <div className="rounded-2xl bg-beige p-6">
              <h2 className="text-2xl text-sage-900">Hal yang perlu diperhatikan</h2>
              <div className="mt-3 space-y-3 leading-relaxed text-sage-900">
                {paragraf(t.perhatian).map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </div>
          )}
          <p className="text-sm text-sage-700">
            Kecocokan treatment ditentukan dokter setelah pemeriksaan. Informasi di halaman ini tidak menggantikan konsultasi langsung.
          </p>
          <ButtonLink href={`/dashboard/pasien/reservasi/treatment?treatment=${t.id}`} variant="primary">Buat janji treatment</ButtonLink>
        </Container>
      </section>
    </>
  );
}
