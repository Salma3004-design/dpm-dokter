import { z } from "zod";
import { PesanWhatsApp } from "@/services/PesanWhatsApp";

const email = z.string().trim().toLowerCase().email("Format email tidak valid");

export const skemaMasuk = z.object({
  email,
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export const skemaDaftar = z
  .object({
    nama: z.string().trim().min(3, "Nama lengkap minimal 3 karakter").max(100, "Nama terlalu panjang"),
    email,
    nomorWhatsapp: z
      .string()
      .transform((s: string) => s.replace(/[\s-]/g, ""))
      .refine((s: string) => /^(\+62|62|0)8\d{8,12}$/.test(s), "Gunakan nomor WhatsApp Indonesia, contoh 081234567890")
      .transform((s: string) => PesanWhatsApp.normalisasiNomor(s)), // disimpan sebagai 62812...
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter")
      .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf")
      .regex(/[0-9]/, "Kata sandi harus mengandung angka"),
    konfirmasi: z.string(),
  })
  .refine((d: { password: string; konfirmasi: string }) => d.password === d.konfirmasi, { path: ["konfirmasi"], message: "Konfirmasi kata sandi tidak sama" });

export const skemaAkunBaru = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(100, "Nama terlalu panjang"),
  email,
  role: z.enum(["admin", "dokter", "pasien"], { message: "Pilih role akun" }),
  nomorWhatsapp: z
    .string()
    .transform((s: string) => s.replace(/[\s-]/g, ""))
    .refine((s: string) => s === "" || /^(\+62|62|0)8\d{8,12}$/.test(s), "Nomor WhatsApp tidak valid, contoh 081234567890")
    .transform((s: string) => (s === "" ? "" : PesanWhatsApp.normalisasiNomor(s))),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter")
    .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf")
    .regex(/[0-9]/, "Kata sandi harus mengandung angka"),
});

export const skemaProfilPasien = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(100, "Nama terlalu panjang"),
  nomorWhatsapp: z
    .string()
    .transform((s: string) => s.replace(/[\s-]/g, ""))
    .refine((s: string) => /^(\+62|62|0)8\d{8,12}$/.test(s), "Gunakan nomor WhatsApp Indonesia, contoh 081234567890")
    .transform((s: string) => PesanWhatsApp.normalisasiNomor(s)),
  tanggalLahir: z
    .string()
    .refine((s: string) => s === "" || (/^\d{4}-\d{2}-\d{2}$/.test(s) && s >= "1900-01-01" && s <= new Date().toISOString().slice(0, 10)), "Tanggal lahir tidak valid")
    .transform((s: string) => (s === "" ? null : s)),
  jenisKelamin: z
    .string()
    .refine((s: string) => s === "" || s === "laki_laki" || s === "perempuan", "Jenis kelamin tidak valid")
    .transform((s: string) => (s === "" ? null : s)),
  alamat: z.string().trim().max(300, "Alamat maksimal 300 karakter"),
});
