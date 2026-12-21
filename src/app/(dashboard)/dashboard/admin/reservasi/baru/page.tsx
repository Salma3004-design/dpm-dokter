import type { Metadata } from "next";
import Link from "next/link";
import { daftarManualAction } from "@/app/actions/reservasi";
import { PageHeader, kartu } from "@/components/dashboard/ui";
import FormReservasi from "@/components/pasien/FormReservasi";
import { wajibIzin } from "@/lib/guard";
import { muatDataKalender } from "@/lib/jadwal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Daftarkan pasien" };

export default async function DaftarkanPasien() {
  await wajibIzin("reservasi:daftarkan-pasien");
  const db = await createClient();
  const [pasien, treatment, kalender] = await Promise.all([
    db.from("users").select("id, name, email").eq("role", "pasien").eq("is_active", true).order("name"),
    db.from("treatments").select("id, nama_treatment, durasi_menit").eq("is_active", true).order("nama_treatment"),
    muatDataKalender(db),
  ]);
  const daftarPasien = ((pasien.data ?? []) as { id: string; name: string; email: string }[]).map((p) => ({ id: p.id, nama: p.name, email: p.email }));
  const daftarTreatment = ((treatment.data ?? []) as { id: string; nama_treatment: string; durasi_menit: number }[])
    .map((t) => ({ id: t.id, nama: t.nama_treatment, durasi: t.durasi_menit }));

  return (
    <>
      <Link href="/dashboard/admin/reservasi" className="text-sm text-sage-700 underline underline-offset-4">Semua reservasi</Link>
      <PageHeader judul="Daftarkan pasien" deskripsi="Untuk pasien yang mendaftar lewat telepon atau datang langsung. Jam hari ini yang sudah lewat tetap bisa dipilih." />
      {daftarPasien.length === 0 ? (
        <p className={kartu}>Belum ada akun pasien. <Link href="/dashboard/admin/akun" className="underline underline-offset-4">Buat akun pasien</Link> terlebih dulu.</p>
      ) : (
        <div className={kartu}>
          <FormReservasi peran="admin" kalender={kalender} treatment={daftarTreatment} pasien={daftarPasien} aksi={daftarManualAction} />
          <p className="mt-4 text-sm text-sage-700">Pasien belum punya akun? <Link href="/dashboard/admin/akun" className="underline underline-offset-4">Buat akun pasien</Link>.</p>
        </div>
      )}
    </>
  );
}
