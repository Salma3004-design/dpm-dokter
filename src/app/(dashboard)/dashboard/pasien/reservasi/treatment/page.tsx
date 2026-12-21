import type { Metadata } from "next";
import Link from "next/link";
import { ajukanReservasiAction } from "@/app/actions/pasien";
import { PageHeader, kartu } from "@/components/dashboard/ui";
import FormReservasi from "@/components/pasien/FormReservasi";
import { UUID_RE } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { muatDataKalender } from "@/lib/jadwal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reservasi Treatment" };

type Props = { searchParams: Promise<{ treatment?: string }> };

export default async function ReservasiTreatment({ searchParams }: Props) {
  const pasien = await wajibIzin("reservasi:ajukan");
  const { treatment: awal } = await searchParams;
  const db = await createClient();
  const [kalender, profil, trt] = await Promise.all([
    muatDataKalender(db),
    db.from("patient_profiles").select("nomor_whatsapp").eq("user_id", pasien.id).maybeSingle(),
    db.from("treatments").select("id, nama_treatment, durasi_menit").eq("is_active", true).order("nama_treatment"),
  ]);
  const daftar = ((trt.data ?? []) as { id: string; nama_treatment: string; durasi_menit: number }[])
    .map((t) => ({ id: t.id, nama: t.nama_treatment, durasi: t.durasi_menit }));

  return (
    <>
      <PageHeader judul="Reservasi Treatment" deskripsi="Pilih treatment (termasuk Acupuncture), lalu tanggal dan jam. Lama kunjungan mengikuti treatment yang dipilih." />
      {!profil.data?.nomor_whatsapp ? (
        <p className={kartu}>Lengkapi <Link href="/dashboard/pasien/profil" className="font-medium underline underline-offset-4">nomor WhatsApp di Profil</Link> dulu agar admin dapat mengonfirmasi jadwal Anda.</p>
      ) : daftar.length === 0 ? (
        <p className={kartu}>Belum ada treatment yang tersedia untuk dipesan. Silakan hubungi praktik.</p>
      ) : (
        <div className={kartu}>
          <FormReservasi peran="pasien" jenisTetap="treatment_aesthetic" kalender={kalender} treatment={daftar}
            treatmentAwal={awal && UUID_RE.test(awal) ? awal : undefined} aksi={ajukanReservasiAction} />
        </div>
      )}
    </>
  );
}
