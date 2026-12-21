import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@/domain/enums";
import type { User } from "@/domain/User";
import { createClient } from "@/lib/supabase/server";
import { AuthService } from "@/services/AuthService";

/** Pengguna login saat ini (di-cache per request agar layout dan halaman tidak query berulang). */
export const getPengguna = cache(async (): Promise<User | null> => {
  return new AuthService(await createClient()).penggunaSaatIni();
});

/**
 * Pagar akses di sisi server (lapisan kedua setelah middleware).
 * Belum login → /login. Salah role → dashboard milik role-nya sendiri.
 */
export async function wajibRole(role: Role): Promise<User> {
  const user = await getPengguna();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(user.dashboardPath);
  return user;
}
