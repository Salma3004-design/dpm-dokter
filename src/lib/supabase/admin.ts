import { createClient } from "@supabase/supabase-js";
import { DomainError } from "@/domain/enums";

/**
 * Client dengan SERVICE ROLE: melewati RLS. HANYA untuk server dan hanya untuk tugas
 * yang memang butuh (misal Admin membuat akun Dokter/Admin, Tahap 4).
 * Jangan pernah diimpor dari Client Component.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") throw new Error("createAdminClient hanya boleh dipakai di server");
  const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!kunci) {
    throw new DomainError("Kunci SUPABASE_SERVICE_ROLE_KEY belum diisi di file .env.local. Ambil dari Supabase > Project Settings > API Keys, lalu restart npm run dev.");
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, kunci, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
