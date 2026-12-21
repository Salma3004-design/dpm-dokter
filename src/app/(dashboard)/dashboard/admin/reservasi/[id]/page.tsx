import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { batalAction, selesaiAction, setujuiAction, tandaiWaAction, tolakAction } from "@/app/actions/reservasi";
import { AreaTeks, Flash, PageHeader, StatusBadge, Tombol, kartu } from "@/components/dashboard/ui";
import { hariTanggal, rentangJam, tanggalID, UUID_RE } from "@/lib/format";
import { wajibIzin } from "@/lib/guard";
import { createClient } from "@/lib/supabase/server";
import { ReservasiRepository } from "@/repositories/ReservasiRepository";
import { susunPesan } from "@/services/PesanReservasi";

export const metadata: Metadata = { title: "Detail reservasi" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; galat?: string }> };

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3">
      <dt className="text-sm text-sage-700">{label}</dt>
      <dd className="text-sage-900 sm:col-span-2">{children || "—"}</dd>
    </div>
  );
}

export default async function DetailReservasi({ params, searchParams }: Props) {
  await wajibIzin("reservasi:proses");
  const [{ id }, { ok, galat }] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();

  const repo = new ReservasiRepository(await createClient());
  const r = await repo.detailLengkap(id);
  if (!r) notFound();
  const [catatan, bentrok] = await Promise.all([
    repo.catatanWhatsapp(id),
    r.reservasi.status === "menunggu" && r.jadwal ? repo.bentrokDengan(r.jadwal.tanggal, r.jadwal.jam_mulai, r.jadwal.jam_selesai, id) : Promise.resolve([]),
  ]);
  const rs = r.reservasi, d = rs.snapshot, pesan = susunPesan(r);
  const bisaBatal = rs.status === "menunggu" || rs.status === "disetujui";

  return (
    <>
      <Link href="/dashboard/admin/reservasi" className="text-sm text-sage-700 underline underline-offset-4">Semua reservasi</Link>
      <PageHeader judul={rs.kode}><StatusBadge status={rs.status} /></PageHeader>
      <Flash ok={ok} galat={galat} />

      <section className={kartu}>
        <dl className="divide-y divide-sage-100">
          <Baris label="Pasien">{r.pasien.nama}<span className="block text-sm text-sage-700">{r.pasien.email}</span></Baris>
          <Baris label="WhatsApp">{r.pasien.whatsapp}</Baris>
          <Baris label="Layanan">{rs.labelLayanan}{r.treatmentNama && ` · ${r.treatmentNama}`}</Baris>
          <Baris label="Jadwal">{r.jadwal && `${hariTanggal(r.jadwal.tanggal)}, ${rentangJam(r.jadwal.jam_mulai, r.jadwal.jam_selesai)}`}</Baris>
          <Baris label="Lama kunjungan">{d.durasi_menit ? `${d.durasi_menit} menit` : null}</Baris>
          <Baris label="Keluhan"><span className="whitespace-pre-line">{d.keluhan}</span></Baris>
          <Baris label="Riwayat penyakit"><span className="whitespace-pre-line">{d.riwayat_penyakit}</span></Baris>
          <Baris label="Riwayat alergi"><span className="whitespace-pre-line">{d.riwayat_alergi}</span></Baris>
          {rs.jenis === "treatment_aesthetic" && <Baris label="Riwayat treatment"><span className="whitespace-pre-line">{d.riwayat_treatment}</span></Baris>}
          <Baris label="Diajukan">{tanggalID(r.tglPengajuan)}</Baris>
          {rs.alasanPenolakan && <Baris label="Alasan penolakan">{rs.alasanPenolakan}</Baris>}
        </dl>
      </section>

      {bentrok.length > 0 && (
        <p role="alert" className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Jam bentrok.</strong> Waktu ini bertumpuk dengan reservasi yang sudah disetujui:{" "}
          {bentrok.map((b) => `${b.pasien.nama} (${rentangJam(b.jadwal!.jam_mulai, b.jadwal!.jam_selesai)})`).join(", ")}.
          Sistem akan menolak persetujuan; tolak pengajuan ini dengan alasan, atau batalkan reservasi yang bertabrakan lebih dulu.
        </p>
      )}

      {rs.status === "menunggu" && (
        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <form action={setujuiAction} className={kartu}>
            <input type="hidden" name="id" value={rs.id} />
            <h2 className="text-xl text-sage-800">Setujui</h2>
            <p className="mb-4 mt-1 text-sm text-sage-700">Jam ini dicadangkan untuk pasien. Pasien menerima notifikasi di akunnya.</p>
            <Tombol>Setujui reservasi</Tombol>
          </form>
          <form action={tolakAction} className={kartu}>
            <input type="hidden" name="id" value={rs.id} />
            <h2 className="text-xl text-sage-800">Tolak</h2>
            <div className="my-3"><AreaTeks label="Alasan penolakan" name="alasan" rows={3} required hint="Wajib diisi dan akan dikirim ke pasien." /></div>
            <Tombol varian="bahaya">Tolak reservasi</Tombol>
          </form>
        </section>
      )}

      {pesan && (
        <section className={`${kartu} mt-8`}>
          <h2 className="text-xl text-sage-800">Konfirmasi lewat WhatsApp</h2>
          <p className="mt-1 text-sm text-sage-700">Sistem hanya menyiapkan pesan. Anda yang menekan kirim di WhatsApp.</p>
          <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-sage-50 p-4 font-sans text-sm text-sage-900">{pesan.build()}</pre>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {r.pasien.whatsapp
              ? <a href={pesan.buatUrl(r.pasien.whatsapp)} target="_blank" rel="noopener noreferrer"
                  className="inline-flex rounded-full bg-sage-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sage-800">Buka WhatsApp</a>
              : <p className="text-sm text-red-900">Pasien belum memiliki nomor WhatsApp.</p>}
            {catatan?.status === "sudah_ditindaklanjuti"
              ? <span className="rounded-full bg-sage-200 px-3 py-1 text-sm">Sudah ditindaklanjuti</span>
              : <form action={tandaiWaAction}><input type="hidden" name="id" value={rs.id} /><Tombol varian="garis">Tandai sudah ditindaklanjuti</Tombol></form>}
          </div>
        </section>
      )}

      {(rs.status === "disetujui" || bisaBatal) && (
        <section className="mt-8 flex flex-wrap gap-3">
          {rs.status === "disetujui" && (
            <form action={selesaiAction}><input type="hidden" name="id" value={rs.id} /><Tombol>Tandai selesai</Tombol></form>
          )}
          {bisaBatal && (
            <form action={batalAction}><input type="hidden" name="id" value={rs.id} /><Tombol varian="garis">Batalkan reservasi</Tombol></form>
          )}
        </section>
      )}
    </>
  );
}
