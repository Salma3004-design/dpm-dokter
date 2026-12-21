"use client";

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-28 text-center">
      <h1 className="text-3xl text-sage-800">Data belum bisa dimuat</h1>
      <p className="mt-3 text-sage-700">
        Periksa dua hal: file <code>.env.local</code> sudah berisi URL dan kunci Supabase, dan project Supabase
        tidak sedang di-pause (buka dashboard Supabase lalu tekan Resume jika perlu).
      </p>
      <button onClick={reset} className="mt-8 rounded-full bg-sage-700 px-6 py-3 text-sm font-semibold text-white hover:bg-sage-800">
        Coba lagi
      </button>
    </div>
  );
}
