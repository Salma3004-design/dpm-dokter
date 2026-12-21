"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { keluarAction } from "@/app/actions/auth";
import { LOGO } from "@/lib/aset";

const MENU = [
  ["/", "Beranda"], ["/dokter", "Dokter"], ["/layanan", "Layanan"],
  ["/treatment", "Treatment"], ["/edukasi", "Edukasi"], ["/kontak", "Kontak"],
] as const;

export interface PenggunaHeader { nama: string; dashboardPath: string }

export default function SiteHeader({ nama, pengguna }: { nama: string; pengguna: PenggunaHeader | null }) {
  const pathname = usePathname();
  const [buka, setBuka] = useState(false);
  const aktif = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-30 bg-sage-800 text-sage-50">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3" onClick={() => setBuka(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="" width={40} height={40} className="h-10 w-10" />
          <span className="font-display text-lg sm:text-xl">{nama}</span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {MENU.map(([href, label]) => (
            <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm transition-colors ${aktif(href) ? "bg-sage-300 text-sage-900" : "text-sage-100 hover:bg-sage-700"}`}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {pengguna ? (
            <>
              <Link href={pengguna.dashboardPath} className="rounded-full bg-peach px-5 py-2 text-sm font-semibold text-sage-900 hover:bg-peach-dark">Dashboard</Link>
              <form action={keluarAction}>
                <button type="submit" className="rounded-full px-4 py-2 text-sm text-sage-100 hover:bg-sage-700">Keluar</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-4 py-2 text-sm text-sage-100 hover:bg-sage-700">Masuk</Link>
              <Link href="/daftar" className="rounded-full bg-peach px-5 py-2 text-sm font-semibold text-sage-900 hover:bg-peach-dark">Daftar</Link>
            </>
          )}
        </div>

        <button type="button" className="rounded-md p-2 lg:hidden" aria-expanded={buka} aria-controls="menu-mobile"
          aria-label={buka ? "Tutup menu" : "Buka menu"} onClick={() => setBuka(!buka)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {buka ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {buka && (
        <nav id="menu-mobile" aria-label="Navigasi utama" className="border-t border-sage-700 px-5 pb-5 pt-3 lg:hidden">
          <ul className="flex flex-col gap-1">
            {MENU.map(([href, label]) => (
              <li key={href}>
                <Link href={href} onClick={() => setBuka(false)} aria-current={aktif(href) ? "page" : undefined}
                  className={`block rounded-lg px-3 py-3 ${aktif(href) ? "bg-sage-300 text-sage-900" : "text-sage-100 hover:bg-sage-700"}`}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-3">
            {pengguna ? (
              <>
                <Link href={pengguna.dashboardPath} onClick={() => setBuka(false)} className="flex-1 rounded-full bg-peach py-3 text-center text-sm font-semibold text-sage-900">Dashboard</Link>
                <form action={keluarAction} className="flex-1">
                  <button type="submit" className="w-full rounded-full border border-sage-500 py-3 text-sm">Keluar</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setBuka(false)} className="flex-1 rounded-full border border-sage-500 py-3 text-center text-sm">Masuk</Link>
                <Link href="/daftar" onClick={() => setBuka(false)} className="flex-1 rounded-full bg-peach py-3 text-center text-sm font-semibold text-sage-900">Daftar</Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
