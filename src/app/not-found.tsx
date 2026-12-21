import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-6 py-32 text-center">
      <h1 className="text-4xl text-sage-800">Halaman tidak ditemukan</h1>
      <p className="mt-3 text-sage-700">Alamat yang Anda buka tidak ada atau sudah dipindahkan.</p>
      <Link href="/" className="mt-8 inline-block rounded-full bg-sage-700 px-6 py-3 text-sm font-semibold text-white hover:bg-sage-800">
        Kembali ke beranda
      </Link>
    </main>
  );
}
