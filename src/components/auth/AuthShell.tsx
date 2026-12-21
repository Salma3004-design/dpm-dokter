import { LOGO } from "@/lib/aset";

/** Kerangka halaman masuk/daftar: panel sage di kiri, formulir di kanan. */
export function AuthShell({ judul, pengantar, children }: { judul: string; pengantar: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] md:grid-cols-12">
      <aside className="flex flex-col justify-center bg-sage-300 px-6 py-12 text-sage-900 md:col-span-5 md:px-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" width={96} height={96} className="h-20 w-20 md:h-24 md:w-24" />
        <h1 className="mt-6 text-4xl sm:text-5xl">{judul}</h1>
        <p className="mt-3 max-w-sm text-lg text-sage-800">{pengantar}</p>
      </aside>
      <div className="flex items-center px-6 py-12 md:col-span-7 md:px-16">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
