import { redirect } from "next/navigation";
import { DomainError } from "@/domain/enums";
import type { Permission, User } from "@/domain/User";
import { getPengguna } from "@/lib/auth";

/** Pagar akses untuk halaman DAN server action: login + punya izin. Tidak punya izin → ke halaman awalnya. */
export async function wajibIzin(izin: Permission): Promise<User> {
  const user = await getPengguna();
  if (!user) redirect("/login");
  if (!user.can(izin)) redirect(user.halamanAwal);
  return user;
}

/** Pesan galat yang aman ditampilkan. Galat tak terduga dicatat di server, pengguna hanya melihat pesan umum. */
export function pesanGalat(e: unknown): string {
  if (e instanceof DomainError) return e.message;
  console.error(e);
  return "Terjadi kesalahan. Silakan coba lagi.";
}
