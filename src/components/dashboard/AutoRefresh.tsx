"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Menyegarkan data halaman secara berkala (hanya saat tab terlihat) agar pesan baru muncul tanpa muat ulang manual. */
export default function AutoRefresh({ detik = 15 }: { detik?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, detik * 1000);
    return () => clearInterval(t);
  }, [router, detik]);
  return null;
}
