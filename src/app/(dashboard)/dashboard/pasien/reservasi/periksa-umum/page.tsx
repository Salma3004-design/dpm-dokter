import type { Metadata } from "next";
import Link from "next/link";
import { ajukanReservasiAction } from "@/app/actions/pasien";
import { PageHeader, kartu } from "@/components/dashboard/ui";
import FormReservasi from "@/components/pasien/FormReservasi";
import { wajibIzin } from "@/lib/guard";
import { muatDataKalender } from "@/lib/jadwal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reservasi Periksa Umum" };

export default async function ReservasiPeriksaUmum() {
  const pasien = await wajibIzin("reservasi:ajukan");
  const db = await createClient();
  const [kalender, profil] = await Promise.all([
    muatDataKalender(db),
    db.from("patient_profiles").select("nomor_whatsapp").eq("user_id", pasien.id).maybeSingle(),
  ]);

  return (
    <>
      <PageHeader judul="Reservasi Periksa Umum" deskripsi={`Pemeriksaan fisik, lab sederhana, serta konseling diet dan penuaan. Lama kunjungan sekitar ${kalender.durasiPeriksaUmum} menit.`} />
      {!profil.data?.nomor_whatsapp ? (
        <p className={kartu}>Lengkapi <Link href="/dashboard/pasien/profil" className="font-medium underline underline-offset-4">nomor WhatsApp di Profil</Link> dulu agar admin dapat mengonfirmasi jadwal Anda.</p>
      ) : (
        <div className={kartu}><FormReservasi peran="pasien" jenisTetap="periksa_umum" kalender={kalender} aksi={ajukanReservasiAction} /></div>
      )}
    </>
  );
}
