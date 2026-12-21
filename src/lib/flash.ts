import { redirect } from "next/navigation";

export interface Pesan { ok?: string; galat?: string }

/** Kembali ke halaman `path` membawa pesan sukses/galat (dibaca komponen <Flash />). */
export function kembali(path: string, pesan: Pesan): never {
  // Pengaman: tujuan harus alamat internal (cegah pengalihan ke situs lain bila ada id yang dimanipulasi)
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.includes("..")) path = "/";
  const q = new URLSearchParams();
  if (pesan.ok) q.set("ok", pesan.ok);
  if (pesan.galat) q.set("galat", pesan.galat);
  redirect(`${path}${path.includes("?") ? "&" : "?"}${q.toString()}`);
}

export const teks = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const angka = (fd: FormData, k: string) => Number(String(fd.get(k) ?? "").replace(/[^\d.-]/g, ""));
