import type { Metadata } from "next";
import { ButtonLink, Container } from "@/components/ui";
import { waUrl } from "@/lib/format";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const metadata: Metadata = { title: "Kontak" };

export default async function KontakPage() {
  const s = await new KontenPublikRepository().getSettings();
  const nomor = s.nomor_whatsapp;
  const instagram = [s.instagram_utama, s.instagram_kedua].filter(Boolean);

  const baris: { label: string; isi: React.ReactNode }[] = [
    { label: "Alamat praktik", isi: s.alamat },
    { label: "Jam praktik", isi: <span className="whitespace-pre-line">{s.jam_operasional}</span> },
    { label: "WhatsApp", isi: nomor ? (s.nomor_tampil ?? `+${nomor}`) : "" },
    { label: "Instagram", isi: instagram.length ? (
      <span className="flex flex-col">{instagram.map((h) => (
        <a key={h} href={`https://instagram.com/${h}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-sage-700">@{h}</a>
      ))}</span>) : "" },
  ];

  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container>
          <h1 className="text-4xl sm:text-5xl">Kontak</h1>
          <p className="mt-3 max-w-xl text-lg text-sage-800">Hubungi praktik untuk bertanya sebelum membuat janji.</p>
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="text-3xl text-sage-800">Mau reservasi?</h2>
            <p className="mt-3 text-lg text-sage-800">
              Buat akun, pilih jadwal yang tersedia, lalu kirim pengajuan. Admin praktik akan mengonfirmasi lewat WhatsApp.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/reservasi">Buat janji</ButtonLink>
              {nomor && <ButtonLink href={waUrl(nomor, "Halo, saya ingin bertanya tentang layanan praktik.")} variant="outline" external>Chat WhatsApp</ButtonLink>}
            </div>
          </div>

          <dl className="space-y-6 rounded-2xl bg-sage-100 p-8 md:col-span-7">
            {baris.filter((b) => b.isi).map((b) => (
              <div key={b.label}>
                <dt className="font-display text-xl text-sage-800">{b.label}</dt>
                <dd className="mt-1 text-lg text-sage-900">{b.isi}</dd>
              </div>
            ))}
            <p className="border-t border-sage-300 pt-5 text-sm text-sage-800">
              Untuk keluhan darurat, segera hubungi layanan gawat darurat terdekat dan jangan menunggu balasan pesan.
            </p>
          </dl>
        </Container>
      </section>
    </>
  );
}
