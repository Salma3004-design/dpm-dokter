import type { SupabaseClient } from "@supabase/supabase-js";
import { DomainError } from "@/domain/enums";
import type { User } from "@/domain/User";
import { slugify } from "@/lib/format";

export interface FotoEdukasi { url: string; thumb?: string; caption: string }
export interface EdukasiInput {
  judul: string;
  isi: string;                       // caption umum, opsional
  status: "draft" | "published";
  foto: FotoEdukasi[];               // minimal 1
}
export interface RingkasEdukasi {
  id: string; judul: string; slug: string; gambar: string | null; gambar_thumb: string | null;
  status: "draft" | "published"; penulis_nama: string | null; published_at: string | null; created_at: string;
}
export interface EdukasiDetail extends RingkasEdukasi { isi_artikel: string; foto: FotoEdukasi[] }

export const MAKS_FOTO = 20;
const MAKS_ISI = 5000;

/**
 * [OOP] ENCAPSULATION: aturan edukasi (hak akses, validasi, slug, urutan foto, pembersihan file)
 * dikumpulkan di satu kelas. Edukasi berbasis foto: foto wajib, isi/caption opsional.
 * Admin DAN Dokter boleh mengelola semua edukasi.
 */
export class EdukasiService {
  constructor(
    private readonly db: SupabaseClient,
    /** Hanya URL dari bucket `media` milik project ini yang diterima (cegah tautan sembarang). */
    private readonly awalanUrlMedia: string = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`,
  ) {}

  static buatSlug(judul: string): string {
    return slugify(judul) || "edukasi";
  }

  validasi(i: EdukasiInput): string[] {
    const e: string[] = [];
    if (i.judul.trim().length < 3) e.push("Judul minimal 3 karakter");
    if (i.judul.trim().length > 150) e.push("Judul maksimal 150 karakter");
    if (i.foto.length < 1) e.push("Unggah minimal satu foto");
    if (i.foto.length > MAKS_FOTO) e.push(`Maksimal ${MAKS_FOTO} foto per edukasi`);
    if (i.isi.trim().length > MAKS_ISI) e.push(`Isi/caption maksimal ${MAKS_ISI} karakter`);
    for (const f of i.foto) {
      if (!f.url.startsWith(this.awalanUrlMedia) || (f.thumb && !f.thumb.startsWith(this.awalanUrlMedia))) e.push("Alamat foto tidak valid. Unggah ulang fotonya.");
      if (f.caption.length > 200) e.push("Caption foto maksimal 200 karakter");
    }
    return [...new Set(e)];
  }

  async daftar(): Promise<RingkasEdukasi[]> {
    const { data, error } = await this.db.from("educations")
      .select("id, judul, slug, gambar, gambar_thumb, status, penulis_nama, published_at, created_at")
      .order("created_at", { ascending: false });
    if (error) throw new DomainError("Gagal memuat daftar edukasi.");
    return data ?? [];
  }

  async ambil(id: string): Promise<EdukasiDetail | null> {
    const { data } = await this.db.from("educations")
      .select("id, judul, slug, gambar, gambar_thumb, isi_artikel, status, penulis_nama, published_at, created_at")
      .eq("id", id).maybeSingle();
    if (!data) return null;
    const { data: foto } = await this.db.from("education_photos")
      .select("url, thumb_url, caption, urutan").eq("education_id", id).order("urutan");
    return {
      ...data, isi_artikel: data.isi_artikel ?? "",
      foto: (foto ?? []).map((f: { url: string; thumb_url: string | null; caption: string | null }) => ({ url: f.url, thumb: f.thumb_url ?? undefined, caption: f.caption ?? "" })),
    };
  }

  /** Membuat edukasi baru (tanpa id) atau memperbarui yang ada. Mengembalikan id. */
  async simpan(user: User, i: EdukasiInput, id?: string): Promise<string> {
    if (!user.can("edukasi:kelola")) throw new DomainError("Anda tidak berhak mengelola edukasi.");
    const galat = this.validasi(i);
    if (galat.length) throw new DomainError(galat.join("; "));

    const lama = id ? await this.ambil(id) : null;
    if (id && !lama) throw new DomainError("Edukasi tidak ditemukan.");

    const kolom = {
      judul: i.judul.trim(), isi_artikel: i.isi.trim(), status: i.status, gambar: i.foto[0].url, gambar_thumb: i.foto[0].thumb ?? null,
      published_at: i.status === "published" ? (lama?.published_at ?? new Date().toISOString()) : null,
    };

    let edukasiId = id;
    if (!edukasiId) {
      const slug = await this.slugUnik(EdukasiService.buatSlug(i.judul));
      const { data, error } = await this.db.from("educations")
        .insert({ ...kolom, slug, author_id: user.id, penulis_nama: user.name }).select("id").single();
      if (error || !data) throw new DomainError("Gagal menyimpan edukasi.");
      edukasiId = data.id as string;
    } else {
      const { error } = await this.db.from("educations").update(kolom).eq("id", edukasiId);
      if (error) throw new DomainError("Gagal memperbarui edukasi.");
      await this.db.from("education_photos").delete().eq("education_id", edukasiId);
    }

    const { error } = await this.db.from("education_photos").insert(
      i.foto.map((f, n) => ({ education_id: edukasiId, url: f.url, thumb_url: f.thumb ?? null, caption: f.caption.trim() || null, urutan: n })));
    if (error) throw new DomainError("Edukasi tersimpan, tetapi foto gagal disimpan. Coba ubah lagi.");

    // Bersihkan file foto yang dibuang dari edukasi
    const sisa = new Set(i.foto.map((f) => f.url));
    await this.hapusBerkas((lama?.foto ?? []).filter((f) => !sisa.has(f.url)).flatMap((f) => [f.url, f.thumb ?? ""]));
    return edukasiId;
  }

  async hapus(user: User, id: string): Promise<void> {
    if (!user.can("edukasi:kelola")) throw new DomainError("Anda tidak berhak menghapus edukasi.");
    const a = await this.ambil(id);
    if (!a) throw new DomainError("Edukasi tidak ditemukan.");
    const { error } = await this.db.from("educations").delete().eq("id", id);
    if (error) throw new DomainError("Gagal menghapus edukasi.");
    await this.hapusBerkas(a.foto.flatMap((f) => [f.url, f.thumb ?? ""]));
  }

  private async slugUnik(dasar: string): Promise<string> {
    for (let n = 1; n <= 30; n++) {
      const calon = n === 1 ? dasar : `${dasar}-${n}`;
      const { data } = await this.db.from("educations").select("id").eq("slug", calon).maybeSingle();
      if (!data) return calon;
    }
    return `${dasar}-${Date.now().toString(36)}`;
  }

  /** Penghapusan berkas bersifat best-effort: kegagalan tidak membatalkan penyimpanan. */
  private async hapusBerkas(urls: string[]): Promise<void> {
    const path = urls.filter((u) => u.startsWith(this.awalanUrlMedia)).map((u) => u.slice(this.awalanUrlMedia.length));
    if (path.length) await this.db.storage.from("media").remove(path).catch(() => undefined);
  }
}
