import type { FotoForm } from "@/components/dashboard/UnggahFoto";

export const awalanMedia = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`;

/** Membaca JSON daftar foto dari form dengan pemeriksaan bentuk data (input dari klien tidak dipercaya). */
export function bacaFoto(mentah: string): FotoForm[] {
  try {
    const j: unknown = JSON.parse(mentah);
    if (!Array.isArray(j)) return [];
    return j
      .filter((x): x is { url: string; thumb?: unknown; caption?: unknown } => !!x && typeof (x as { url?: unknown }).url === "string")
      .map((x) => ({ url: x.url, thumb: typeof x.thumb === "string" ? x.thumb : undefined, caption: typeof x.caption === "string" ? x.caption : "" }));
  } catch {
    return [];
  }
}
