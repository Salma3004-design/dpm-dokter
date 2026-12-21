import type { Metadata } from "next";
import { ButtonLink, Container } from "@/components/ui";
import { getPengguna } from "@/lib/auth";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const metadata: Metadata = { title: "Buat janji" };

export default async function ReservasiPublik() {
  const [pengguna, layanan] = await Promise.all([getPengguna(), new KontenPublikRepository().getLayanan()]);
  const deskripsi = (slug: string) => layanan.find((l) => l.slug === slug)?.deskripsi;
  const pilihan = [
    { judul: "Periksa Umum", href: "/dashboard/pasien/reservasi/periksa-umum", isi: deskripsi("periksa-umum") ?? "Pemeriksaan kesehatan umum dan konsultasi keluhan." },
    { judul: "Treatment Aesthetic", href: "/dashboard/pasien/reservasi/treatment", isi: deskripsi("treatment-aesthetic") ?? "Perawatan estetika kulit dan wajah." },
  ];
  const bukanPasien = pengguna && pengguna.role !== "pasien";

  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container>
          <h1 className="text-4xl sm:text-5xl">Buat janji</h1>
          <p className="mt-3 max-w-xl text-lg text-sage-800">Pilih jenis pendaftaran. Admin akan mengonfirmasi jadwal Anda lewat WhatsApp.</p>
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container>
          {bukanPasien && (
            <p className="mb-8 rounded-2xl bg-sage-100 p-5 text-sage-900">
              Anda masuk sebagai {pengguna.role === "admin" ? "admin" : "dokter"}. Reservasi dibuat oleh pasien; admin dapat mendaftarkan pasien secara manual dari dashboard.
            </p>
          )}
          {!pengguna && (
            <p className="mb-8 rounded-2xl bg-sage-100 p-5 text-sage-900">
              Anda perlu <a href="/login" className="font-medium underline underline-offset-4">masuk</a> atau <a href="/daftar" className="font-medium underline underline-offset-4">mendaftar</a> terlebih dahulu.
              Setelah itu Anda langsung diarahkan ke formulir yang Anda pilih.
            </p>
          )}
          <div className="grid gap-6 md:grid-cols-2">
            {pilihan.map((p) => (
              <div key={p.judul} className="flex flex-col rounded-2xl border border-sage-200 bg-white p-8">
                <h2 className="text-2xl text-sage-800">{p.judul}</h2>
                <p className="mt-2 flex-1 text-sage-800">{p.isi}</p>
                <div className="mt-6"><ButtonLink href={bukanPasien ? pengguna.dashboardPath : p.href}>Isi formulir {p.judul}</ButtonLink></div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
