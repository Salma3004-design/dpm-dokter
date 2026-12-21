import type { Metadata } from "next";
import { buatAkunAction, ubahAktifAction } from "@/app/actions/akun";
import { Chip, Flash, Isian, PageHeader, Pilihan, Tombol, kartu, tdCls, thCls } from "@/components/dashboard/ui";
import type { Role } from "@/domain/enums";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Akun & Pasien" };

type Props = { searchParams: Promise<{ role?: string; ok?: string; galat?: string }> };
const ROLE: [Role, string][] = [["admin", "Admin"], ["dokter", "Dokter"], ["pasien", "Pasien"]];

export default async function AkunPage({ searchParams }: Props) {
  const admin = await wajibIzin("akun:kelola");
  const { role: rq, ok, galat } = await searchParams;
  const filter = ROLE.find(([k]) => k === rq)?.[0];
  const db = await createClient();
  let q = db.from("users").select("id, name, email, role, is_active").order("created_at", { ascending: false });
  if (filter) q = q.eq("role", filter);
  const [{ data: akun }, { data: profil }] = await Promise.all([q, db.from("patient_profiles").select("user_id, nomor_whatsapp")]);
  const wa = new Map(((profil ?? []) as { user_id: string; nomor_whatsapp: string | null }[]).map((p) => [p.user_id, p.nomor_whatsapp]));
  const daftar = (akun ?? []) as { id: string; name: string; email: string; role: Role; is_active: boolean }[];

  return (
    <>
      <PageHeader judul="Akun & Pasien" deskripsi="Kelola akun admin, dokter, dan pasien. Akun yang dinonaktifkan tidak bisa masuk." />
      <Flash ok={ok} galat={galat} />

      <details className={`${kartu} mb-8`}>
        <summary className="cursor-pointer font-medium text-sage-800">Tambah akun baru</summary>
        <form action={buatAkunAction} className="mt-5 grid gap-5 sm:grid-cols-2">
          <Isian label="Nama lengkap" name="nama" required />
          <Isian label="Email" name="email" type="email" required />
          <Pilihan label="Role" name="role" required defaultValue="pasien" opsi={ROLE.map(([k, l]) => [k, l])} />
          <Isian label="Nomor WhatsApp" name="nomorWhatsapp" type="tel" placeholder="081234567890" hint="Wajib diisi untuk pasien agar admin bisa mengonfirmasi jadwal." />
          <Isian label="Kata sandi sementara" name="password" type="text" required hint="Minimal 8 karakter, huruf dan angka. Sampaikan ke pemilik akun." />
          <div className="flex items-end"><Tombol>Buat akun</Tombol></div>
        </form>
      </details>

      <div className="mb-6 flex flex-wrap gap-2">
        <Chip href="/dashboard/admin/akun" aktif={!filter}>Semua</Chip>
        {ROLE.map(([k, l]) => <Chip key={k} href={`/dashboard/admin/akun?role=${k}`} aktif={filter === k}>{l}</Chip>)}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-sage-200 bg-white">
        <table className="w-full min-w-[40rem]">
          <thead className="bg-sage-100"><tr>
            <th className={thCls}>Nama</th><th className={thCls}>Role</th><th className={thCls}>WhatsApp</th><th className={thCls}>Status</th><th className={thCls}><span className="sr-only">Aksi</span></th>
          </tr></thead>
          <tbody className="divide-y divide-sage-100">
            {daftar.map((a) => (
              <tr key={a.id}>
                <td className={tdCls}><span className="font-medium">{a.name}</span><span className="block text-sage-700">{a.email}</span></td>
                <td className={tdCls}>{ROLE.find(([k]) => k === a.role)?.[1]}</td>
                <td className={tdCls}>{wa.get(a.id) ?? "—"}</td>
                <td className={tdCls}>{a.is_active ? "Aktif" : <span className="text-red-900">Nonaktif</span>}</td>
                <td className={tdCls}>
                  {a.id !== admin.id && (
                    <form action={ubahAktifAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="aktif" value={a.is_active ? "0" : "1"} />
                      <Tombol varian={a.is_active ? "bahaya" : "garis"}>{a.is_active ? "Nonaktifkan" : "Aktifkan"}</Tombol>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
