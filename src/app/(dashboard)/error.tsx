"use client";

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="text-3xl text-sage-800">Halaman belum bisa dimuat</h1>
      <p className="mt-3 text-sage-700">
        Terjadi gangguan saat mengambil data. Coba muat ulang. Jika tetap gagal, periksa koneksi internet Anda
        atau hubungi admin.
      </p>
      <button onClick={reset} className="mt-8 rounded-full bg-sage-700 px-6 py-3 text-sm font-semibold text-white hover:bg-sage-800">
        Coba lagi
      </button>
    </div>
  );
}
