import type { Metadata } from "next";
import { simpanProfilAction } from "@/app/actions/dokter";
import { AreaTeks, Flash, Isian, PageHeader, Tombol, kartu } from "@/components/dashboard/ui";
import UnggahFoto from "@/components/dashboard/UnggahFoto";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil Dokter" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };

export default async function ProfilDokter({ searchParams }: Props) {
  const dokter = await wajibIzin("profil:kelola");
  const { ok, galat } = await searchParams;
  const { data: p } = await (await createClient()).from("doctor_profiles").select("*").eq("user_id", dokter.id).maybeSingle();

  return (
    <>
      <PageHeader judul="Profil Dokter" deskripsi="Tampil di halaman Dokter dan beranda website." />
      <Flash ok={ok} galat={galat} />
      {!p ? (
        <p className={kartu}>Profil dokter belum dibuat. Hubungi admin untuk membuatkannya.</p>
      ) : (
        <form action={simpanProfilAction} className={`${kartu} space-y-5`}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Isian label="Nama dokter" name="nama_dokter" required defaultValue={p.nama_dokter} />
            <Isian label="Gelar" name="gelar" defaultValue={p.gelar} />
          </div>
          <div>
            <p className="text-sm font-medium text-sage-900">Foto profil</p>
            <div className="mt-2">
              <UnggahFoto nama="foto" maks={1} denganCaption={false} folder="dokter" awal={p.foto ? [{ url: p.foto, caption: "" }] : []} />
            </div>
          </div>
          <AreaTeks label="Tentang dokter" name="deskripsi" rows={10} defaultValue={p.deskripsi} hint="Pisahkan paragraf dengan satu baris kosong. Paragraf pertama juga tampil di beranda." />
          <AreaTeks label="Riwayat pendidikan" name="pendidikan" rows={6} defaultValue={p.pendidikan} hint="Satu baris per riwayat, format: tahun | uraian. Contoh: 1999–2006 | Fakultas Kedokteran Universitas Brawijaya, Malang." />
          <AreaTeks label="Pengalaman kerja" name="pengalaman" rows={10} defaultValue={p.pengalaman} hint="Format sama (tahun | uraian). Baris tanpa tanda | tampil sebagai paragraf pengantar." />
          <AreaTeks label="Kompetensi & keahlian" name="kompetensi" rows={10} defaultValue={p.kompetensi} hint="Satu baris per kompetensi, format: judul | uraian." />
          <AreaTeks label="Sertifikasi & pengembangan profesional" name="sertifikasi" rows={9} defaultValue={p.sertifikasi} hint="Awali dengan &quot;- &quot; untuk butir daftar. Baris tanpa awalan tampil sebagai paragraf." />
          <Tombol>Simpan profil</Tombol>
        </form>
      )}
    </>
  );
}
