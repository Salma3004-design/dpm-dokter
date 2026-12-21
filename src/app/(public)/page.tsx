import Link from "next/link";
import { ButtonLink, Container, LeafSpray, Portrait, SectionHeading, EmptyState } from "@/components/ui";
import { DESKRIPSI_DOKTER_DEFAULT, FOTO_DOKTER_HERO, FOTO_DOKTER_PROFIL } from "@/lib/aset";
import { paragraf, ringkas, rupiah, tanggalID, waUrl } from "@/lib/format";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export default async function Beranda() {
  const repo = new KontenPublikRepository();
  const [settings, layanan, treatments, edukasi, dokter] = await Promise.all([
    repo.getSettings(), repo.getLayanan(), repo.getTreatments(), repo.getEdukasi(), repo.getDokter(),
  ]);
  const namaDokter = dokter?.nama_dokter ?? settings.nama_dokter ?? "dr. Trika Rahmawati";

  return (
    <>
      {/* Hero */}
      <section className="bg-sage-300 text-sage-900">
        <Container className="grid items-center gap-10 py-16 md:grid-cols-12 md:py-24">
          <div className="md:col-span-7">
            <p className="font-medium text-sage-800">{settings.nama_praktik}</p>
            <h1 className="mt-4 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
              {settings.tagline ?? "Keep Your Healthy and Wellness With Me"}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-sage-800">
              Reservasi pemeriksaan umum dan treatment secara online. Jadwal Anda dikonfirmasi oleh admin praktik lewat WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/reservasi" variant="primary">Buat janji</ButtonLink>
              <ButtonLink href="/layanan" variant="outline">Lihat layanan</ButtonLink>
            </div>
          </div>
          <div className="relative md:col-span-5">
            <LeafSpray className="absolute -right-8 top-0 h-[26rem] text-sage-500 opacity-40" />
            <div className="relative mx-auto aspect-[4/5] w-64 overflow-hidden rounded-t-full rounded-b-3xl border-4 border-sage-50 bg-sage-200 sm:w-72">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={FOTO_DOKTER_HERO} alt={namaDokter} width={900} height={1124} className="h-full w-full object-cover object-top" />
            </div>
            <div className="relative -mt-8 mx-auto w-72 rounded-2xl bg-sage-50 p-5 text-ink shadow-lg md:ml-0">
              <p className="font-display text-lg text-sage-800">Jam praktik</p>
              <p className="mt-1 whitespace-pre-line text-sm text-sage-800">{settings.jam_operasional}</p>
            </div>
          </div>
        </Container>
      </section>

      {/* Edukasi terbaru: foto-sentris, tepat setelah hero */}
      {edukasi.length > 0 && (
      <section className="bg-sage-100 py-16 md:py-24">
        <Container>
          <SectionHeading title="Edukasi terbaru">Informasi kesehatan dari dokter dalam bentuk foto dan infografis.</SectionHeading>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {edukasi.slice(0, 3).map((a) => (
              <Link key={a.id} href={`/edukasi/${a.slug}`} className="group block overflow-hidden rounded-2xl bg-white transition-shadow hover:shadow-lg">
                {a.gambar
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={a.gambar_thumb ?? a.gambar} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover" />
                  : <div className="aspect-[4/5] w-full bg-sage-200" />}
                <div className="p-5">
                  <h3 className="text-xl text-sage-800 group-hover:underline">{a.judul}</h3>
                  {a.published_at && <p className="mt-1 text-sm text-sage-700">{tanggalID(a.published_at)}</p>}
                </div>
              </Link>
            ))}
          </div>
          {edukasi.length > 3 && <p className="mt-6"><Link href="/edukasi" className="text-sage-700 underline underline-offset-4">Lihat semua edukasi</Link></p>}
        </Container>
      </section>
      )}

      {/* Layanan: daftar baris, bukan kartu seragam */}
      <section className="py-16 md:py-24">
        <Container>
          <SectionHeading title="Layanan">Pilih jenis layanan yang sesuai dengan kebutuhan Anda.</SectionHeading>
          {layanan.length === 0 ? <EmptyState>Daftar layanan belum tersedia.</EmptyState> : (
            <ul className="mt-10 divide-y divide-sage-200 border-y border-sage-200">
              {layanan.map((l) => (
                <li key={l.id} className="grid gap-2 py-6 md:grid-cols-12 md:items-baseline md:gap-6">
                  <h3 className="text-2xl text-sage-800 md:col-span-4">{l.nama_layanan}</h3>
                  <p className="text-sage-800 md:col-span-6">{l.deskripsi}</p>
                  <p className="md:col-span-2 md:text-right">
                    <Link href="/layanan" className="text-sage-700 underline underline-offset-4 hover:text-sage-900">Selengkapnya</Link>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </section>

      {/* Dokter */}
      <section className="bg-sage-100 py-16 md:py-24">
        <Container className="grid items-center gap-10 md:grid-cols-12">
          <div className="md:col-span-4"><Portrait nama={namaDokter} foto={dokter?.foto ?? FOTO_DOKTER_PROFIL} /></div>
          <div className="md:col-span-8">
            <h2 className="text-3xl text-sage-800 sm:text-4xl">{namaDokter}</h2>
            {(dokter?.gelar ?? settings.gelar) && <p className="mt-1 text-sage-700">{dokter?.gelar ?? settings.gelar}</p>}
            <p className="mt-5 max-w-2xl text-lg text-sage-800">
              {paragraf(dokter?.deskripsi)[0] || DESKRIPSI_DOKTER_DEFAULT}
            </p>
            <div className="mt-8"><ButtonLink href="/dokter" variant="outline">Lihat profil lengkap</ButtonLink></div>
          </div>
        </Container>
      </section>

      {/* Treatment */}
      <section className="py-16 md:py-24">
        <Container>
          <SectionHeading title="Treatment">Informasi lengkap tiap treatment tersedia sebelum Anda membuat janji.</SectionHeading>
          {treatments.length === 0 ? (
            <EmptyState>Daftar treatment belum tersedia. Hubungi praktik lewat WhatsApp untuk informasi terbaru.</EmptyState>
          ) : (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {treatments.slice(0, 3).map((t) => (
                <Link key={t.id} href={`/treatment/${t.id}`}
                  className="flex flex-col rounded-2xl border border-sage-200 bg-white p-6 transition-colors hover:border-sage-400">
                  <h3 className="text-xl text-sage-800">{t.nama_treatment}</h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sage-700">{t.deskripsi}</p>
                  {t.harga != null && <p className="mt-4 text-sm font-medium text-sage-800">Mulai {rupiah(t.harga)}</p>}
                </Link>
              ))}
            </div>
          )}
          {treatments.length > 3 && <p className="mt-6"><Link href="/treatment" className="text-sage-700 underline underline-offset-4">Lihat semua treatment</Link></p>}
        </Container>
      </section>

      {/* Ajakan */}
      <section className="bg-sage-300 py-16 text-sage-900 md:py-20">
        <Container className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-4xl">Siap membuat janji?</h2>
            <p className="mt-2 text-sage-800">Daftar akun, pilih jadwal, dan kirim pengajuan. Admin akan menghubungi Anda lewat WhatsApp.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/daftar" variant="primary">Daftar sekarang</ButtonLink>
            {settings.nomor_whatsapp && (
              <ButtonLink href={waUrl(settings.nomor_whatsapp, "Halo, saya ingin bertanya tentang layanan praktik.")} variant="outline" external>
                Tanya lewat WhatsApp
              </ButtonLink>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
