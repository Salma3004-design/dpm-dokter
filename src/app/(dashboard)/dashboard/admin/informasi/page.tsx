import type { Metadata } from "next";
import { simpanInformasiAction } from "@/app/actions/master";
import { AreaTeks, Flash, Isian, PageHeader, Tombol, kartu } from "@/components/dashboard/ui";
import { wajibIzin } from "@/lib/guard";
import { KontenPublikRepository } from "@/repositories/KontenPublikRepository";

export const metadata: Metadata = { title: "Informasi Website" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function InformasiAdmin({ searchParams }: Props) {
  await wajibIzin("informasi:kelola");
  const { ok, galat } = await searchParams;
  const s = await new KontenPublikRepository().getSettings();

  return (
    <>
      <PageHeader judul="Informasi Website" deskripsi="Nama, kontak, alamat, dan jam praktik yang tampil di beranda, kontak, dan footer." />
      <Flash ok={ok} galat={galat} />
      <form action={simpanInformasiAction} className={`${kartu} space-y-5`}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Isian label="Lama kunjungan Periksa Umum (menit)" name="durasi_periksa_umum" type="number" min={5} max={120} step={5} required defaultValue={s.durasi_periksa_umum ?? "15"}
            hint="Dipakai untuk menghitung jam selesai reservasi Periksa Umum." />
          <Isian label="Nama praktik" name="nama_praktik" required defaultValue={s.nama_praktik} />
          <Isian label="Nama dokter" name="nama_dokter" defaultValue={s.nama_dokter} />
          <Isian label="Gelar" name="gelar" defaultValue={s.gelar} />
          <Isian label="Tagline" name="tagline" defaultValue={s.tagline} />
          <Isian label="Nomor WhatsApp (untuk tautan)" name="nomor_whatsapp" defaultValue={s.nomor_whatsapp} hint="Format 62…, tanpa spasi atau +. Contoh: 6281252830633" />
          <Isian label="Nomor WhatsApp (tampilan)" name="nomor_tampil" defaultValue={s.nomor_tampil} hint="Contoh: 0812-5283-0633" />
          <Isian label="Instagram utama" name="instagram_utama" defaultValue={s.instagram_utama} hint="Tanpa @" />
          <Isian label="Instagram kedua" name="instagram_kedua" defaultValue={s.instagram_kedua} hint="Tanpa @" />
        </div>
        <AreaTeks label="Alamat praktik" name="alamat" rows={2} defaultValue={s.alamat} />
        <AreaTeks label="Jam praktik" name="jam_operasional" rows={4} defaultValue={s.jam_operasional} hint="Hanya teks tampilan di website. Jam yang bisa dipesan pasien diatur di menu Jadwal." />
        <Tombol>Simpan informasi</Tombol>
      </form>
    </>
  );
}
