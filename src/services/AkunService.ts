import type { SupabaseClient } from "@supabase/supabase-js";
import { DomainError, type Role } from "@/domain/enums";
import type { User } from "@/domain/User";

export interface DataAkunBaru {
  nama: string;
  email: string;
  password: string;
  role: Role;
  nomorWhatsapp?: string;
}

/**
 * [OOP] ENCAPSULATION + DEPENDENCY INJECTION
 * Pengelolaan akun oleh Admin. Menerima client ber-service-role lewat constructor,
 * sehingga kunci rahasia tidak tersebar ke kelas lain.
 */
export class AkunService {
  constructor(private readonly admin: SupabaseClient) {}

  async buat(pembuat: User, d: DataAkunBaru): Promise<string> {
    if (!pembuat.can("akun:kelola")) throw new DomainError("Hanya Admin yang dapat membuat akun.");
    const { data, error } = await this.admin.auth.admin.createUser({
      email: d.email, password: d.password, email_confirm: true,
      user_metadata: { name: d.nama, nomor_whatsapp: d.nomorWhatsapp ?? "" },
    });
    if (error || !data?.user) {
      const m = (error?.message ?? "").toLowerCase();
      throw new DomainError(m.includes("already") || m.includes("registered")
        ? "Email ini sudah terdaftar." : "Gagal membuat akun. Periksa kembali isian Anda.");
    }
    const id = data.user.id as string;
    // Trigger database selalu membuat akun sebagai pasien; naikkan role di sini (service role).
    if (d.role !== "pasien") {
      const { error: e2 } = await this.admin.from("users").update({ role: d.role }).eq("id", id);
      if (e2) throw new DomainError("Akun dibuat, tetapi role gagal diatur. Ubah role lewat SQL Editor.");
    }
    if (d.role === "dokter") {
      await this.admin.from("doctor_profiles").insert({ user_id: id, nama_dokter: d.nama });
    }
    return id;
  }

  async setAktif(pembuat: User, id: string, aktif: boolean): Promise<void> {
    if (!pembuat.can("akun:kelola")) throw new DomainError("Hanya Admin yang dapat mengubah status akun.");
    if (!aktif && id === pembuat.id) throw new DomainError("Anda tidak dapat menonaktifkan akun Anda sendiri.");
    const { error } = await this.admin.from("users").update({ is_active: aktif }).eq("id", id);
    if (error) throw new DomainError("Gagal mengubah status akun.");
  }
}
