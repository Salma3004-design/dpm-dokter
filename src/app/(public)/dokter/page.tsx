import type { Metadata } from "next";
import { ButtonLink, Container, Portrait } from "@/components/ui";
import { CV_DOKTER, DESKRIPSI_DOKTER_DEFAULT, FOTO_DOKTER_PROFIL } from "@/lib/aset";
import { type BarisProfil, paragraf, parseDaftar } from "@/lib/format";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const metadata: Metadata = { title: "Profil dokter" };

/** Menampilkan isi profil berformat sederhana: baris "tahun | uraian", butir "- …", atau paragraf. */
function DaftarProfil({ isi }: { isi: BarisProfil[] }) {
  const blok: BarisProfil[][] = [];
  for (const b of isi) {
    const akhir = blok[blok.length - 1];
    if (akhir && akhir[0].tipe === b.tipe) akhir.push(b); else blok.push([b]);
  }
  return (
    <div className="space-y-5">
      {blok.map((g, i) => {
        if (g[0].tipe === "baris") {
          return (
            <dl key={i} className="divide-y divide-sage-200 border-y border-sage-200">
              {(g as Extract<BarisProfil, { tipe: "baris" }>[]).map((r, j) => (
                <div key={j} className="grid gap-1 py-3 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-medium text-sage-800 sm:col-span-4">{r.kiri}</dt>
                  <dd className="text-sage-900 sm:col-span-8">{r.kanan}</dd>
                </div>
              ))}
            </dl>
          );
        }
        if (g[0].tipe === "butir") {
          return (
            <ul key={i} className="list-disc space-y-2 pl-5 text-sage-900 marker:text-sage-500">
              {(g as Extract<BarisProfil, { tipe: "butir" }>[]).map((r, j) => <li key={j}>{r.isi}</li>)}
            </ul>
          );
        }
        return <div key={i} className="space-y-3 text-lg leading-relaxed text-sage-800">{(g as Extract<BarisProfil, { tipe: "teks" }>[]).map((r, j) => <p key={j}>{r.isi}</p>)}</div>;
      })}
    </div>
  );
}

export default async function ProfilDokterPage() {
  const repo = new KontenPublikRepository();
  const [settings, dokter] = await Promise.all([repo.getSettings(), repo.getDokter()]);
  const nama = dokter?.nama_dokter ?? settings.nama_dokter ?? "dr. Trika Rahmawati";
  const gelar = dokter?.gelar ?? settings.gelar;
  const tentang = paragraf(dokter?.deskripsi ?? DESKRIPSI_DOKTER_DEFAULT);
  const kompetensi = parseDaftar(dokter?.kompetensi).filter((b): b is Extract<BarisProfil, { tipe: "baris" }> => b.tipe === "baris");
  const bagian: [string, string | null | undefined][] = [["Riwayat pendidikan", dokter?.pendidikan], ["Pengalaman kerja", dokter?.pengalaman]];

  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container className="grid items-center gap-10 md:grid-cols-12">
          <div className="md:col-span-4"><Portrait nama={nama} foto={dokter?.foto ?? FOTO_DOKTER_PROFIL} /></div>
          <div className="md:col-span-8">
            <h1 className="text-4xl sm:text-5xl">{nama}</h1>
            {gelar && <p className="mt-2 text-lg text-sage-800">{gelar}</p>}
            <p className="mt-4 max-w-xl text-lg text-sage-800">Dokter umum dengan perhatian lebih pada akupunktur, aging &amp; wellness, dan estetika.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/reservasi" variant="primary">Buat janji</ButtonLink>
              <ButtonLink href="#cv" variant="outline">Lihat CV lengkap</ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container className="max-w-3xl">
          <h2 className="text-3xl text-sage-800">Tentang dokter</h2>
          <div className="mt-5 space-y-5 text-lg leading-relaxed text-sage-800">
            {tentang.map((p, i) => <p key={i} className={p.startsWith("Komitmen pelayanan") ? "rounded-2xl bg-sage-100 p-5 text-sage-900" : ""}>{p}</p>)}
          </div>
        </Container>
      </section>

      {bagian.some(([, isi]) => parseDaftar(isi).length > 0) && (
        <section className="bg-sage-100 py-14 md:py-20">
          <Container className="grid gap-12 lg:grid-cols-2">
            {bagian.filter(([, isi]) => parseDaftar(isi).length > 0).map(([judul, isi]) => (
              <div key={judul}>
                <h2 className="mb-5 text-3xl text-sage-800">{judul}</h2>
                <DaftarProfil isi={parseDaftar(isi)} />
              </div>
            ))}
          </Container>
        </section>
      )}

      {kompetensi.length > 0 && (
        <section className="py-14 md:py-20">
          <Container>
            <h2 className="text-3xl text-sage-800">Kompetensi &amp; keahlian</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {kompetensi.map((k) => (
                <div key={k.kiri} className="rounded-2xl border border-sage-200 bg-white p-5">
                  <h3 className="text-xl text-sage-800">{k.kiri}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-sage-800">{k.kanan}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>
      )}

      {parseDaftar(dokter?.sertifikasi).length > 0 && (
        <section className="bg-sage-100 py-14 md:py-20">
          <Container className="max-w-3xl">
            <h2 className="mb-5 text-3xl text-sage-800">Sertifikasi &amp; pengembangan profesional</h2>
            <DaftarProfil isi={parseDaftar(dokter?.sertifikasi)} />
          </Container>
        </section>
      )}

      <section id="cv" className="scroll-mt-20 py-14 md:py-20">
        <Container className="max-w-3xl text-center">
          <h2 className="text-3xl text-sage-800">CV dokter</h2>
          <p className="mt-2 text-sage-800">Ringkasan pendidikan, pengalaman, kompetensi, dan layanan utama dalam satu lembar.</p>
          <a href={CV_DOKTER} target="_blank" rel="noopener noreferrer" className="mt-8 block overflow-hidden rounded-2xl border border-sage-200 bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CV_DOKTER} alt={`CV ${nama}`} width={1024} height={1536} loading="lazy" className="mx-auto h-auto w-full max-w-xl" />
          </a>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href={CV_DOKTER} variant="outline" external>Buka ukuran penuh</ButtonLink>
            <a href={CV_DOKTER} download={`CV-${nama.replace(/\s+/g, "-")}.jpg`}
              className="inline-flex items-center justify-center rounded-full border border-sage-700 px-6 py-3 text-sm font-semibold text-sage-800 transition-colors hover:bg-sage-100">Unduh CV</a>
          </div>
        </Container>
      </section>
    </>
  );
}
