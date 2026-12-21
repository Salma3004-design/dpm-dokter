import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { User, type UserRow } from "@/domain/User";

/**
 * Gerbang akses:
 *  1. Menyegarkan sesi login (token Supabase) pada setiap permintaan yang punya cookie sesi.
 *  2. /dashboard/* hanya untuk yang sudah login, dan hanya dashboard milik role-nya.
 *  3. /login dan /daftar dialihkan ke dashboard bila sudah login.
 * Pengunjung tanpa cookie sesi tidak memicu panggilan ke Supabase sama sekali.
 */
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const tujuanLogin = `${path}${request.nextUrl.search}`; // query ikut dibawa (mis. ?treatment=…)
  const adalahDashboard = path === "/dashboard" || path.startsWith("/dashboard/");
  const adalahHalamanAuth = path === "/login" || path === "/daftar";
  const punyaSesi = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));

  const ke = (tujuan: string, response?: NextResponse) => {
    const r = NextResponse.redirect(new URL(tujuan, request.url));
    response?.cookies.getAll().forEach((c) => r.cookies.set(c)); // bawa cookie sesi yang baru
    return r;
  };

  if (!punyaSesi) {
    if (adalahDashboard) return ke(`/login?next=${encodeURIComponent(tujuanLogin)}`);
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (daftar: { name: string; value: string; options?: CookieOptions }[]) => {
          daftar.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          daftar.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: auth } = await supabase.auth.getUser(); // divalidasi ke server Auth, bukan hanya membaca cookie
  if (!auth.user) {
    return adalahDashboard ? ke(`/login?next=${encodeURIComponent(tujuanLogin)}`, response) : response;
  }
  if (!adalahDashboard && !adalahHalamanAuth) return response;

  const { data: profil } = await supabase
    .from("users").select("id, name, email, role, is_active").eq("id", auth.user.id).maybeSingle();
  if (!profil || !profil.is_active) {
    await supabase.auth.signOut();
    return ke("/login?pesan=nonaktif", response);
  }

  const user = User.fromRow(profil as UserRow); // polimorfisme: tiap role punya jalur dan tujuan awalnya
  const dashboard = user.dashboardPath;
  if (adalahHalamanAuth) return ke(user.halamanAwal, response);
  if (path !== dashboard && !path.startsWith(dashboard + "/")) return ke(dashboard, response);
  return response;
}

export const config = {
  // Semua halaman kecuali berkas statis
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)"],
};
