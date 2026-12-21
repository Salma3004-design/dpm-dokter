import Link from "next/link";
import { LOGO } from "@/lib/aset";
import { waUrl } from "@/lib/format";

export default function SiteFooter({ settings }: { settings: Record<string, string> }) {
  const nama = settings.nama_praktik ?? "DPM dr. Trika Rahmawati";
  const instagram = [settings.instagram_utama, settings.instagram_kedua].filter(Boolean);
  return (
    <footer className="bg-sage-900 text-sage-200">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="" width={48} height={48} className="h-12 w-12" />
            <p className="font-display text-2xl text-sage-50">{nama}</p>
          </div>
          {settings.gelar && <p className="mt-3 text-sm">{settings.gelar}</p>}
          <p className="mt-3 max-w-sm italic">{settings.tagline}</p>
        </div>
        <nav aria-label="Tautan footer" className="md:col-span-3">
          <p className="font-medium text-sage-50">Halaman</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[["/dokter", "Profil dokter"], ["/layanan", "Layanan"], ["/treatment", "Treatment"], ["/edukasi", "Edukasi"], ["/kontak", "Kontak"]].map(([h, l]) => (
              <li key={h}><Link href={h} className="hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="md:col-span-4">
          <p className="font-medium text-sage-50">Hubungi praktik</p>
          <ul className="mt-3 space-y-3 text-sm">
            {settings.alamat && <li>{settings.alamat}</li>}
            {settings.jam_operasional && <li className="whitespace-pre-line">{settings.jam_operasional}</li>}
            {settings.nomor_whatsapp && (
              <li><a href={waUrl(settings.nomor_whatsapp)} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
                WhatsApp {settings.nomor_tampil ?? ""}
              </a></li>
            )}
            {instagram.map((h) => (
              <li key={h}><a href={`https://instagram.com/${h}`} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Instagram @{h}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-sage-800">
        <p className="mx-auto w-full max-w-6xl px-5 py-5 text-xs text-sage-300 sm:px-8">
          Informasi di website ini bersifat edukatif dan tidak menggantikan pemeriksaan atau saran langsung dari dokter.
          © {new Date().getFullYear()} {nama}.
        </p>
      </div>
    </footer>
  );
}
