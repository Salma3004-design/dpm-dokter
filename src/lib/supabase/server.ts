import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

type CookieUntukDiset = { name: string; value: string; options?: CookieOptions };

/** Client untuk Server Component / Server Action. Mengikuti sesi pengguna (RLS aktif). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (daftar: CookieUntukDiset[]) => {
          try {
            daftar.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Dipanggil dari Server Component: aman diabaikan (sesi di-refresh di middleware)
          }
        },
      },
    },
  );
}
