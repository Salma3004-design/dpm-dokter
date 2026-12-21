import Link from "next/link";
import { notFound } from "next/navigation";
import { hapusEdukasiAction } from "@/app/actions/edukasi";
import EdukasiForm from "@/components/dashboard/EdukasiForm";
import { Flash, Kosong, PageHeader, TautanTombol, Tombol, tdCls, thCls } from "@/components/dashboard/ui";
import { tanggalID, UUID_RE } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { EdukasiService } from "@/services/EdukasiService";

/** Halaman edukasi yang dipakai bersama oleh dashboard Admin dan Dokter (hak akses sama). */
type Peran = "admin" | "dokter";

export async function DaftarEdukasi({ peran, ok, galat }: { peran: Peran; ok?: string; galat?: string }) {
  const daftar = await new EdukasiService(await createClient()).daftar();
  const dasar = `/dashboard/${peran}/edukasi`;
  return (
    <>
      <PageHeader judul="Edukasi" deskripsi="Unggah foto edukasi dengan judul dan caption opsional. Admin dan dokter bisa mengubah semua edukasi.">
        <TautanTombol href={`${dasar}/baru`}>Unggah edukasi</TautanTombol>
      </PageHeader>
      <Flash ok={ok} galat={galat} />
      {daftar.length === 0 ? <Kosong>Belum ada edukasi. Mulai dengan mengunggah foto pertama.</Kosong> : (
        <div className="overflow-x-auto rounded-2xl border border-sage-200 bg-white">
          <table className="w-full min-w-[38rem]">
            <thead className="bg-sage-100"><tr>
              <th className={thCls}><span className="sr-only">Foto</span></th><th className={thCls}>Judul</th><th className={thCls}>Status</th><th className={thCls}>Pengunggah</th><th className={thCls}>Dibuat</th>
            </tr></thead>
            <tbody className="divide-y divide-sage-100">
              {daftar.map((a) => (
                <tr key={a.id}>
                  <td className={`${tdCls} w-20`}>
                    {a.gambar
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={a.gambar_thumb ?? a.gambar} alt="" loading="lazy" className="h-16 w-16 rounded-lg object-cover" />
                      : <span className="block h-16 w-16 rounded-lg bg-sage-100" />}
                  </td>
                  <td className={tdCls}><Link href={`${dasar}/${a.id}`} className="font-medium underline underline-offset-4">{a.judul}</Link></td>
                  <td className={tdCls}>{a.status === "published"
                    ? <span className="rounded-full bg-sage-200 px-3 py-1 text-xs">Terbit</span>
                    : <span className="rounded-full bg-stone-200 px-3 py-1 text-xs">Draf</span>}</td>
                  <td className={tdCls}>{a.penulis_nama ?? "—"}</td>
                  <td className={tdCls}>{tanggalID(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function BuatEdukasi({ peran }: { peran: Peran }) {
  return (
    <>
      <PageHeader judul="Unggah edukasi" />
      <EdukasiForm kembaliHref={`/dashboard/${peran}/edukasi`} />
    </>
  );
}

export async function UbahEdukasi({ peran, id, galat }: { peran: Peran; id: string; galat?: string }) {
  if (!UUID_RE.test(id)) notFound();
  const a = await new EdukasiService(await createClient()).ambil(id);
  if (!a) notFound();
  return (
    <>
      <PageHeader judul="Ubah edukasi" deskripsi={a.status === "published" ? `Terbit di website: /edukasi/${a.slug}` : "Masih draf, belum tampil di website."} />
      <Flash galat={galat} />
      <EdukasiForm awal={a} kembaliHref={`/dashboard/${peran}/edukasi`} />
      <details className="mt-10 rounded-2xl border border-red-200 p-5">
        <summary className="cursor-pointer text-sm font-medium text-red-900">Hapus edukasi ini</summary>
        <form action={hapusEdukasiAction} className="mt-4 space-y-3">
          <input type="hidden" name="id" value={a.id} />
          <p className="text-sm text-sage-900">Edukasi beserta seluruh fotonya akan dihapus permanen dan tidak bisa dikembalikan.</p>
          <Tombol varian="bahaya">Ya, hapus edukasi</Tombol>
        </form>
      </details>
    </>
  );
}
