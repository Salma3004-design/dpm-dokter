import type { SupabaseClient } from "@supabase/supabase-js";
import { createAnonClient } from "@/lib/supabase/anon";
import { RepositoryError } from "./ReservasiRepository";

export interface Layanan { id: string; nama_layanan: string; slug: string; deskripsi: string | null; gambar: string | null }
export interface Treatment {
  id: string; service_id: string; nama_treatment: string; deskripsi: string | null; manfaat: string | null;
  indikasi: string | null; prosedur: string | null; perhatian: string | null; harga: number | null; durasi_menit: number; gambar: string | null;
  validated_at: string | null;
}
export interface FotoArtikel { url: string; caption: string | null }
export interface Edukasi {
  id: string; judul: string; slug: string; gambar: string | null; gambar_thumb: string | null;
  isi_artikel: string | null; published_at: string | null; penulis_nama: string | null;
}
export interface EdukasiLengkap extends Edukasi { foto: FotoArtikel[] }
/** Data ringan untuk daftar/kartu (tanpa teks medis yang panjang). */
export type RingkasTreatment = Pick<Treatment, "id" | "service_id" | "nama_treatment" | "deskripsi" | "harga" | "durasi_menit" | "gambar">;
export interface ProfilDokter {
  nama_dokter: string; gelar: string | null; foto: string | null; deskripsi: string | null;
  pendidikan: string | null; sertifikasi: string | null; pengalaman: string | null; kompetensi: string | null;
}

/**
 * [OOP] ENCAPSULATION: semua query konten publik dikumpulkan di satu kelas.
 * Halaman tidak perlu tahu nama tabel/kolom; cukup memanggil method.
 */
export class KontenPublikRepository {
  constructor(private readonly db: SupabaseClient = createAnonClient()) {}

  private unwrap<T>(res: { data: T | null; error: { message: string } | null }, fallback: T): T {
    if (res.error) throw new RepositoryError(res.error.message);
    return res.data ?? fallback;
  }

  async getSettings(): Promise<Record<string, string>> {
    const rows = this.unwrap<{ key: string; value: string | null }[]>(
      await this.db.from("site_settings").select("key, value"), []);
    return Object.fromEntries(rows.map((r) => [r.key, r.value ?? ""]));
  }

  async getDokter(): Promise<ProfilDokter | null> {
    const rows = this.unwrap<ProfilDokter[]>(
      await this.db.from("doctor_profiles")
        .select("nama_dokter, gelar, foto, deskripsi, pendidikan, sertifikasi, pengalaman, kompetensi").limit(1), []);
    return rows[0] ?? null;
  }

  async getLayanan(): Promise<Layanan[]> {
    return this.unwrap<Layanan[]>(
      await this.db.from("services").select("id, nama_layanan, slug, deskripsi, gambar")
        .eq("is_active", true).order("created_at"), []);
  }

  async getTreatments(): Promise<RingkasTreatment[]> {
    return this.unwrap<RingkasTreatment[]>(
      await this.db.from("treatments").select("id, service_id, nama_treatment, deskripsi, harga, durasi_menit, gambar")
        .eq("is_active", true).order("nama_treatment"), []);
  }

  async getTreatment(id: string): Promise<Treatment | null> {
    return this.unwrap<Treatment | null>(
      await this.db.from("treatments").select("*").eq("id", id).eq("is_active", true).maybeSingle(), null);
  }

  async getEdukasi(): Promise<Edukasi[]> {
    return this.unwrap<Edukasi[]>(
      await this.db.from("educations")
        .select("id, judul, slug, gambar, gambar_thumb, isi_artikel, published_at, penulis_nama")
        .eq("status", "published").order("published_at", { ascending: false }), []);
  }

  async getEdukasiBySlug(slug: string): Promise<EdukasiLengkap | null> {
    const a = this.unwrap<Edukasi | null>(
      await this.db.from("educations")
        .select("id, judul, slug, gambar, gambar_thumb, isi_artikel, published_at, penulis_nama")
        .eq("slug", slug).eq("status", "published").maybeSingle(), null);
    if (!a) return null;
    const foto = this.unwrap<FotoArtikel[]>(
      await this.db.from("education_photos").select("url, caption").eq("education_id", a.id).order("urutan"), []);
    return { ...a, foto };
  }
}
