import type { Role } from "./enums";

export type Permission =
  | "reservasi:ajukan" | "reservasi:daftarkan-pasien" | "reservasi:proses"
  | "reservasi:ringkasan" | "reservasi:detail-disetujui"
  | "akun:kelola" | "jadwal:kelola" | "layanan:kelola" | "treatment:kelola"
  | "informasi:kelola" | "edukasi:kelola" | "treatment:validasi"
  | "profil:kelola" | "profil:pasien" | "konsultasi:balas" | "konsultasi:mulai";

export interface MenuItem { href: string; label: string }

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
}

/**
 * [OOP] ABSTRACTION + INHERITANCE
 * Kelas abstrak User adalah kerangka bersama. Admin, Dokter, dan Pasien mewarisinya
 * dan mengisi bagian yang berbeda (role, tujuan setelah login, menu, hak akses).
 */
export abstract class User {
  constructor(
    private readonly _id: string,
    private _name: string,
    private readonly _email: string,
    private readonly _isActive: boolean,
  ) {}

  // [OOP] ENCAPSULATION: atribut private, diakses lewat getter (read-only dari luar)
  get id(): string { return this._id; }
  get name(): string { return this._name; }
  get email(): string { return this._email; }
  get isActive(): boolean { return this._isActive; }

  abstract get role(): Role;
  abstract get dashboardPath(): string;
  /** Tujuan setelah login. Admin/Dokter ke dashboard, Pasien ke beranda website. */
  abstract get halamanAwal(): string;
  abstract get menu(): MenuItem[];
  protected abstract get permissions(): ReadonlySet<Permission>;

  /** Pengecekan hak akses (BR-02). Akun nonaktif tidak punya hak apa pun. */
  can(permission: Permission): boolean {
    return this._isActive && this.permissions.has(permission);
  }

  /** [OOP] FACTORY: memilih subclass yang tepat dari baris database. */
  static fromRow(row: UserRow): User {
    switch (row.role) {
      case "admin":  return new Admin(row.id, row.name, row.email, row.is_active);
      case "dokter": return new Dokter(row.id, row.name, row.email, row.is_active);
      case "pasien": return new Pasien(row.id, row.name, row.email, row.is_active);
    }
  }
}

// [OOP] POLYMORPHISM: getter yang sama, perilaku berbeda per subclass
export class Admin extends User {
  get role(): Role { return "admin"; }
  get dashboardPath(): string { return "/dashboard/admin"; }
  get halamanAwal(): string { return this.dashboardPath; }
  get menu(): MenuItem[] {
    const d = this.dashboardPath;
    return [
      { href: d, label: "Ringkasan" }, { href: `${d}/reservasi`, label: "Reservasi" },
      { href: `${d}/akun`, label: "Akun & Pasien" }, { href: `${d}/layanan`, label: "Layanan" },
      { href: `${d}/treatment`, label: "Treatment" }, { href: `${d}/jadwal`, label: "Jadwal" },
      { href: `${d}/edukasi`, label: "Edukasi" }, { href: `${d}/informasi`, label: "Informasi Website" },
    ];
  }
  protected get permissions(): ReadonlySet<Permission> {
    return new Set<Permission>([
      "reservasi:proses", "reservasi:ringkasan", "reservasi:daftarkan-pasien",
      "akun:kelola", "jadwal:kelola", "layanan:kelola", "treatment:kelola",
      "informasi:kelola", "edukasi:kelola",
    ]);
  }
}

export class Dokter extends User {
  get role(): Role { return "dokter"; }
  get dashboardPath(): string { return "/dashboard/dokter"; }
  get halamanAwal(): string { return this.dashboardPath; }
  get menu(): MenuItem[] {
    const d = this.dashboardPath;
    return [
      { href: d, label: "Ringkasan" }, { href: `${d}/pasien`, label: "Pasien" },
      { href: `${d}/konsultasi`, label: "Konsultasi" }, { href: `${d}/treatment`, label: "Informasi Treatment" },
      { href: `${d}/edukasi`, label: "Edukasi" }, { href: `${d}/profil`, label: "Profil Dokter" },
    ];
  }
  protected get permissions(): ReadonlySet<Permission> {
    // Dokter TIDAK punya "reservasi:proses" (tidak boleh menyetujui/menolak)
    return new Set<Permission>([
      "reservasi:ringkasan", "reservasi:detail-disetujui", "edukasi:kelola", "treatment:validasi",
      "profil:kelola", "konsultasi:balas",
    ]);
  }
}

export class Pasien extends User {
  get role(): Role { return "pasien"; }
  get dashboardPath(): string { return "/dashboard/pasien"; }
  get halamanAwal(): string { return "/"; }
  get menu(): MenuItem[] {
    const d = this.dashboardPath;
    return [
      { href: d, label: "Ringkasan" }, { href: `${d}/reservasi/periksa-umum`, label: "Reservasi Periksa Umum" },
      { href: `${d}/reservasi/treatment`, label: "Reservasi Treatment" }, { href: `${d}/riwayat`, label: "Riwayat Reservasi" },
      { href: `${d}/notifikasi`, label: "Notifikasi" }, { href: `${d}/konsultasi`, label: "Konsultasi" },
      { href: `${d}/profil`, label: "Profil" },
    ];
  }
  protected get permissions(): ReadonlySet<Permission> {
    return new Set<Permission>(["reservasi:ajukan", "profil:pasien", "konsultasi:mulai"]);
  }
}
