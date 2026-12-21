import type { Metadata } from "next";
import Link from "next/link";
import { bacaNotifikasiAction } from "@/app/actions/pasien";
import { Kosong, PageHeader, Tombol } from "@/components/dashboard/ui";
import { tanggalID } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notifikasi" };

type Notif = { id: string; reservation_id: string | null; title: string; message: string; is_read: boolean; created_at: string };

export default async function NotifikasiPasien() {
  await wajibIzin("reservasi:ajukan");
  const { data } = await (await createClient()).from("notifications")
    .select("id, reservation_id, title, message, is_read, created_at").order("created_at", { ascending: false }).limit(50);
  const daftar = (data ?? []) as Notif[];
  const belum = daftar.filter((n) => !n.is_read).length;

  return (
    <>
      <PageHeader judul="Notifikasi" deskripsi="Kabar terbaru tentang status reservasi Anda.">
        {belum > 0 && (
          <form action={bacaNotifikasiAction}><input type="hidden" name="id" value="semua" /><Tombol varian="garis">Tandai semua dibaca ({belum})</Tombol></form>
        )}
      </PageHeader>
      {daftar.length === 0 ? <Kosong>Belum ada notifikasi.</Kosong> : (
        <ul className="space-y-3">
          {daftar.map((n) => (
            <li key={n.id} className={`rounded-2xl border p-5 ${n.is_read ? "border-sage-200 bg-white" : "border-sage-400 bg-sage-100"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl text-sage-800">{n.title}{!n.is_read && <span className="ml-2 rounded-full bg-sage-700 px-2 py-0.5 align-middle text-xs text-white">Baru</span>}</h2>
                  <p className="mt-1 text-sage-900">{n.message}</p>
                  <p className="mt-2 text-sm text-sage-700">{tanggalID(n.created_at)}</p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {n.reservation_id && <Link href={`/dashboard/pasien/riwayat/${n.reservation_id}`} className="underline underline-offset-4">Lihat reservasi</Link>}
                  {!n.is_read && <form action={bacaNotifikasiAction}><input type="hidden" name="id" value={n.id} /><Tombol varian="garis">Tandai dibaca</Tombol></form>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
