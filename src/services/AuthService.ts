import type { SupabaseClient } from "@supabase/supabase-js";
import { DomainError } from "@/domain/enums";
import { User, type UserRow } from "@/domain/User";

export interface DataDaftar {
  nama: string;
  email: string;
  password: string;
  nomorWhatsapp: string;
}

/**
 * Lapisan logika autentikasi. Mengembalikan objek domain `User` (Admin/Dokter/Pasien),
 * sehingga pemanggil cukup bertanya `user.dashboardPath` tanpa if-else per role.
 * Client Supabase di-INJECT lewat constructor (Dependency Injection).
 */
export class AuthService {
  constructor(private readonly db: SupabaseClient) {}

  /** Registrasi publik. Role SELALU pasien: ditentukan trigger database, bukan data dari klien (BR-01). */
  async daftarPasien(d: DataDaftar): Promise<{ perluVerifikasiEmail: boolean }> {
    const { data, error } = await this.db.auth.signUp({
      email: d.email,
      password: d.password,
      options: { data: { name: d.nama, nomor_whatsapp: d.nomorWhatsapp } },
    });
    if (error) throw new DomainError(AuthService.terjemah(error.message));
    // Jika verifikasi email aktif, Supabase menyamarkan email yang sudah terdaftar (identities kosong).
    if (data.user && data.user.identities?.length === 0) {
      throw new DomainError("Email ini sudah terdaftar. Silakan masuk.");
    }
    return { perluVerifikasiEmail: !data.session };
  }

  async masuk(email: string, password: string): Promise<User> {
    const { error } = await this.db.auth.signInWithPassword({ email, password });
    if (error) throw new DomainError(AuthService.terjemah(error.message));
    const user = await this.penggunaSaatIni();
    if (!user) {
      await this.db.auth.signOut();
      throw new DomainError("Akun Anda tidak aktif. Silakan hubungi praktik.");
    }
    return user;
  }

  async keluar(): Promise<void> {
    await this.db.auth.signOut();
  }

  /** Pengguna yang sedang login (divalidasi ke server Auth), atau null bila belum login / akun nonaktif. */
  async penggunaSaatIni(): Promise<User | null> {
    const { data: auth } = await this.db.auth.getUser();
    if (!auth.user) return null;
    const { data } = await this.db
      .from("users").select("id, name, email, role, is_active").eq("id", auth.user.id).maybeSingle();
    if (!data) return null;
    const user = User.fromRow(data as UserRow);
    return user.isActive ? user : null;
  }

  private static terjemah(pesan: string): string {
    const m = pesan.toLowerCase();
    if (m.includes("invalid login")) return "Email atau kata sandi salah.";
    if (m.includes("already registered")) return "Email ini sudah terdaftar. Silakan masuk.";
    if (m.includes("not confirmed")) return "Email Anda belum diverifikasi. Periksa kotak masuk email Anda.";
    if (m.includes("rate limit") || m.includes("security purposes")) return "Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.";
    if (m.includes("password")) return "Kata sandi tidak memenuhi syarat keamanan.";
    return "Terjadi kesalahan. Silakan coba lagi.";
  }
}
