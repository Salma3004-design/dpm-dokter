import AutoRefresh from "@/components/dashboard/AutoRefresh";
import { AreaTeks, Tombol, kartu } from "@/components/dashboard/ui";
import type { DetailKonsultasi } from "@/services/KonsultasiService";

const waktu = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));

/** Percakapan konsultasi: dipakai bersama oleh Dokter dan Pasien. Hanya Dokter yang punya tombol tutup. */
export default function Percakapan({ k, sayaId, aksiKirim, aksiTutup }: {
  k: DetailKonsultasi; sayaId: string;
  aksiKirim: (fd: FormData) => void | Promise<void>; aksiTutup?: (fd: FormData) => void | Promise<void>;
}) {
  const terbuka = k.status === "terbuka";
  return (
    <>
      {terbuka && <AutoRefresh detik={15} />}
      <section className={`${kartu} space-y-4`} aria-label="Percakapan">
        {k.pesan.length === 0 && <p className="text-sage-700">Belum ada pesan.</p>}
        {k.pesan.map((p) => {
          const milikSaya = p.senderId === sayaId;
          return (
            <div key={p.id} className={`flex ${milikSaya ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${milikSaya ? "bg-sage-700 text-white" : "bg-sage-100 text-sage-900"}`}>
                <p className="whitespace-pre-line">{p.message}</p>
                <p className={`mt-1 text-xs ${milikSaya ? "text-sage-200" : "text-sage-700"}`}>{milikSaya ? "Anda" : p.senderNama} · {waktu(p.created_at)}</p>
              </div>
            </div>
          );
        })}
      </section>

      {terbuka ? (
        <>
          <form action={aksiKirim} className={`${kartu} mt-6 space-y-4`}>
            <input type="hidden" name="id" value={k.id} />
            <AreaTeks label="Pesan" name="pesan" rows={3} required />
            <Tombol>Kirim pesan</Tombol>
          </form>
          {aksiTutup && (
            <form action={aksiTutup} className="mt-4">
              <input type="hidden" name="id" value={k.id} />
              <Tombol varian="garis">Tutup konsultasi</Tombol>
            </form>
          )}
        </>
      ) : (
        <p className="mt-6 rounded-2xl bg-stone-100 p-4 text-sm text-stone-800">Konsultasi ini sudah ditutup oleh dokter.</p>
      )}
    </>
  );
}
