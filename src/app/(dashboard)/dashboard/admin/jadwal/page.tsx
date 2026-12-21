import type { Metadata } from "next";
import { hapusSesiAction, hapusTutupAction, simpanSesiAction, tambahSesiAction, tambahTutupAction } from "@/app/actions/master";
import { Flash, Isian, PageHeader, Pilihan, Tombol, kartu } from "@/components/dashboard/ui";
import { hariIniWIB, hariTanggal } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Jadwal Praktik" };

type Props = { searchParams: Promise<{ ok?: string; galat?: string }> };
type Sesi = { id: string; hari: number; nama: string; jam_mulai: string; jam_selesai: string; is_active: boolean };
type Tutup = { id: string; tanggal: string; sesi_id: string | null; alasan: string | null };

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const URUTAN = [1, 2, 3, 4, 5, 6, 0];

export default async function JadwalAdmin({ searchParams }: Props) {
  await wajibIzin("jadwal:kelola");
  const { ok, galat } = await searchParams;
  const db = await createClient();
  const [s, t] = await Promise.all([
    db.from("practice_sessions").select("id, hari, nama, jam_mulai, jam_selesai, is_active").order("jam_mulai"),
    db.from("practice_closures").select("id, tanggal, sesi_id, alasan").gte("tanggal", hariIniWIB()).order("tanggal"),
  ]);
  const sesi = (s.data ?? []) as Sesi[];
  const tutup = (t.data ?? []) as Tutup[];
  const namaSesi = new Map(sesi.map((x) => [x.id, x.nama]));
  const namaUnik = [...new Set(sesi.map((x) => x.nama))];

  return (
    <>
      <PageHeader judul="Jadwal Praktik" deskripsi="Atur sesi praktik per hari. Pasien memilih tanggal dan jam mulainya sendiri di dalam sesi; lama kunjungan mengikuti layanan, dan Anda yang menyetujui." />
      <Flash ok={ok} galat={galat} />

      <div className="grid gap-4 md:grid-cols-2">
        {URUTAN.map((h) => {
          const daftar = sesi.filter((x) => x.hari === h);
          return (
            <section key={h} className={kartu}>
              <h2 className="font-display text-2xl text-sage-800">{HARI[h]}</h2>
              {daftar.length === 0 && <p className="mt-2 text-sm text-sage-700">Belum ada sesi, jadi reservasi online tidak dibuka pada hari ini.</p>}
              <ul className="mt-3 space-y-4">
                {daftar.map((x) => (
                  <li key={x.id} className="rounded-xl border border-sage-200 p-4">
                    <form action={simpanSesiAction} className="grid grid-cols-2 gap-3">
                      <input type="hidden" name="id" value={x.id} />
                      <div className="col-span-2"><Isian label="Nama sesi" name="nama" required defaultValue={x.nama} /></div>
                      <Isian label="Mulai" name="jamMulai" type="time" required defaultValue={x.jam_mulai.slice(0, 5)} />
                      <Isian label="Selesai" name="jamSelesai" type="time" required defaultValue={x.jam_selesai.slice(0, 5)} />
                      <label className="col-span-2 flex items-center gap-2 text-sm text-sage-900">
                        <input type="checkbox" name="aktif" defaultChecked={x.is_active} className="h-4 w-4 accent-sage-700" /> Buka untuk reservasi
                      </label>
                      <div className="col-span-2 flex flex-wrap gap-2">
                        <Tombol>Simpan</Tombol>
                        <Tombol varian="bahaya" formAction={hapusSesiAction}>Hapus sesi</Tombol>
                      </div>
                    </form>
                  </li>
                ))}
              </ul>
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-sage-800">Tambah sesi di hari {HARI[h]}</summary>
                <form action={tambahSesiAction} className="mt-3 grid grid-cols-2 gap-3">
                  <input type="hidden" name="hari" value={h} />
                  <div className="col-span-2"><Isian label="Nama sesi" name="nama" required placeholder="Sesi 3" /></div>
                  <Isian label="Mulai" name="jamMulai" type="time" required />
                  <Isian label="Selesai" name="jamSelesai" type="time" required />
                  <div className="col-span-2"><Tombol>Tambah sesi</Tombol></div>
                </form>
              </details>
            </section>
          );
        })}
      </div>

      <section className={`${kartu} mt-10`}>
        <h2 className="font-display text-2xl text-sage-800">Tutup tanggal tertentu</h2>
        <p className="mt-1 text-sm text-sage-700">Untuk libur atau cuti. Pasien tidak bisa memesan pada tanggal atau sesi yang ditutup. Reservasi yang sudah ada tidak berubah otomatis.</p>
        <form action={tambahTutupAction} className="mt-4 grid gap-4 sm:grid-cols-4">
          <Isian label="Tanggal" name="tanggal" type="date" required min={hariIniWIB()} />
          <Pilihan label="Yang ditutup" name="namaSesi" defaultValue="" opsi={[["", "Seluruh hari"], ...namaUnik.map((n): [string, string] => [n, n])]} />
          <Isian label="Alasan (opsional)" name="alasan" placeholder="Libur nasional" />
          <div className="flex items-end"><Tombol>Tutup tanggal</Tombol></div>
        </form>

        {tutup.length > 0 && (
          <ul className="mt-6 divide-y divide-sage-100">
            {tutup.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <span className="font-medium text-sage-900">{hariTanggal(x.tanggal)}</span>
                  <span className="text-sage-700"> · {x.sesi_id ? namaSesi.get(x.sesi_id) ?? "Satu sesi" : "Seluruh hari"}{x.alasan ? ` · ${x.alasan}` : ""}</span>
                </span>
                <form action={hapusTutupAction}><input type="hidden" name="id" value={x.id} /><Tombol varian="garis">Buka kembali</Tombol></form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
