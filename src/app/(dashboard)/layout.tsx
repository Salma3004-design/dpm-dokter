import Link from "next/link";
import { redirect } from "next/navigation";
import DashboardNav from "@/components/dashboard/DashboardNav";
import { keluarAction } from "@/app/actions/auth";
import { getPengguna } from "@/lib/auth";
import { LOGO } from "@/lib/aset";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const LABEL = { admin: "Admin", dokter: "Dokter", pasien: "Pasien" } as const;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getPengguna();
  if (!user) redirect("/login");

  // Jumlah notifikasi belum dibaca (khusus pasien) untuk lencana di menu
  const lencana: Record<string, number> = {};
  if (user.role === "pasien") {
    const { count } = await (await createClient()).from("notifications").select("id", { count: "exact", head: true }).eq("is_read", false);
    lencana[`${user.dashboardPath}/notifikasi`] = count ?? 0;
  }

  return (
    <div className="min-h-screen lg:flex">
      <aside className="flex flex-col bg-sage-800 text-sage-50 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
        <Link href={user.dashboardPath} className="flex items-center gap-3 px-5 py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="" width={40} height={40} className="h-10 w-10" />
          <span className="font-display text-lg leading-tight">Dashboard<br /><span className="text-sm text-sage-200">{LABEL[user.role]}</span></span>
        </Link>
        <DashboardNav items={user.menu} akar={user.dashboardPath} lencana={lencana} />
        <div className="mt-auto hidden border-t border-sage-700 p-5 text-sm lg:block">
          <p className="truncate font-medium">{user.name}</p>
          <p className="truncate text-sage-200">{user.email}</p>
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/" className="text-sage-100 underline underline-offset-4 hover:text-white">Buka website</Link>
            <form action={keluarAction}>
              <button type="submit" className="w-full rounded-full bg-peach px-4 py-2 font-semibold text-sage-900 hover:bg-peach-dark">Keluar</button>
            </form>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-sage-700 px-5 py-3 text-sm lg:hidden">
          <Link href="/" className="underline underline-offset-4">Buka website</Link>
          <form action={keluarAction}><button type="submit" className="rounded-full bg-peach px-4 py-1.5 font-semibold text-sage-900">Keluar</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
