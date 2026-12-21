import type { Metadata } from "next";
import { simpanProfilPasienAction } from "@/app/actions/pasien";
import { AreaTeks, Flash, Isian, PageHeader, Pilihan, Tombol, kartu } from "@/components/dashboard/ui";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function ProfilPasien({ searchParams }: Props) {
  const pasien = await wajibIzin("profil:pasien");
  const { ok, galat } = await searchParams;
  const { data: p } = await (await createClient()).from("patient_profiles")
    .select("tanggal_lahir, jenis_kelamin, nomor_whatsapp, alamat").eq("user_id", pasien.id).maybeSingle();

  return (
    <>
      <PageHeader judul="Profil" deskripsi="Data ini membantu admin mengonfirmasi jadwal dan dokter mempersiapkan pemeriksaan." />
      <Flash ok={ok} galat={galat} />
      <form action={simpanProfilPasienAction} className={`${kartu} space-y-5`}>
        <Isian label="Nama lengkap" name="nama" required defaultValue={pasien.name} />
        <div>
          <label className="block text-sm font-medium text-sage-900">Email</label>
          <p className="mt-1 rounded-xl bg-sage-50 px-4 py-2.5 text-sage-800">{pasien.email}</p>
          <p className="mt-1 text-sm text-sage-700">Email tidak dapat diubah dari sini.</p>
        </div>
        <Isian label="Nomor WhatsApp" name="nomorWhatsapp" type="tel" required defaultValue={p?.nomor_whatsapp} placeholder="081234567890"
          hint="Admin menghubungi Anda lewat nomor ini untuk mengonfirmasi jadwal." />
        <div className="grid gap-5 sm:grid-cols-2">
          <Isian label="Tanggal lahir" name="tanggalLahir" type="date" defaultValue={p?.tanggal_lahir} />
          <Pilihan label="Jenis kelamin" name="jenisKelamin" kosong="— pilih —" defaultValue={p?.jenis_kelamin}
            opsi={[["perempuan", "Perempuan"], ["laki_laki", "Laki-laki"]]} />
        </div>
        <AreaTeks label="Alamat" name="alamat" rows={2} defaultValue={p?.alamat} />
        <Tombol>Simpan profil</Tombol>
      </form>
    </>
  );
}
