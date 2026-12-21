import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Container, EmptyState } from "@/components/ui";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const metadata: Metadata = { title: "Layanan" };

export default async function LayananPage() {
  const repo = new KontenPublikRepository();
  const [layanan, treatments] = await Promise.all([repo.getLayanan(), repo.getTreatments()]);

  return (
    <>
      <section className="bg-sage-300 py-14 text-sage-900 md:py-20">
        <Container>
          <h1 className="text-4xl sm:text-5xl">Layanan</h1>
          <p className="mt-3 max-w-xl text-lg text-sage-800">Tiga jenis layanan yang dapat Anda reservasi secara online.</p>
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container>
          {layanan.length === 0 ? <EmptyState>Daftar layanan belum tersedia.</EmptyState> : (
            <ul className="divide-y divide-sage-200 border-y border-sage-200">
              {layanan.map((l) => {
                const jumlah = treatments.filter((t) => t.service_id === l.id).length;
                return (
                  <li key={l.id} className="grid gap-4 py-10 md:grid-cols-12 md:gap-10">
                    <h2 className="text-3xl text-sage-800 md:col-span-4">{l.nama_layanan}</h2>
                    <div className="md:col-span-8">
                      <p className="text-lg leading-relaxed text-sage-800">{l.deskripsi}</p>
                      <div className="mt-5 flex flex-wrap items-center gap-4">
                        <ButtonLink href="/reservasi">Buat janji</ButtonLink>
                        {jumlah > 0 && (
                          <Link href="/treatment" className="text-sage-700 underline underline-offset-4 hover:text-sage-900">
                            Lihat {jumlah} treatment
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Container>
      </section>
    </>
  );
}
