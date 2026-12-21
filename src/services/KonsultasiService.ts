import type { SupabaseClient } from "@supabase/supabase-js";
import { DomainError } from "@/domain/enums";
import type { User } from "@/domain/User";

export interface RingkasKonsultasi {
  id: string; subject: string; status: "terbuka" | "selesai";
  pasienNama: string; pesanTerakhir: string | null; waktuTerakhir: string;
}
export interface PesanKonsultasi { id: string; senderId: string; senderNama: string; message: string; created_at: string }
export interface DetailKonsultasi {
  id: string; subject: string; status: "terbuka" | "selesai"; patientId: string; doctorId: string;
  pasienNama: string; dokterNama: string; pesan: PesanKonsultasi[];
}

const MAKS_PESAN = 2000;

/**
 * [OOP] ENCAPSULATION: aturan konsultasi (siapa boleh membalas, batas panjang pesan, hanya
 * konsultasi terbuka yang menerima pesan, hanya dokter yang menutup) ada di satu kelas.
 * Database (RLS) memeriksa ulang sebagai lapisan pengaman terakhir.
 */
export class KonsultasiService {
  constructor(private readonly db: SupabaseClient) {}

  private bolehBerpesan(user: User): boolean {
    return user.can("konsultasi:balas") || user.can("konsultasi:mulai");
  }

  async daftar(): Promise<RingkasKonsultasi[]> {
    const { data, error } = await this.db.from("consultations")
      .select("id, subject, status, patient_id, created_at").order("created_at", { ascending: false });
    if (error) throw new DomainError("Gagal memuat daftar konsultasi.");
    const rows = (data ?? []) as { id: string; subject: string; status: "terbuka" | "selesai"; patient_id: string; created_at: string }[];
    if (rows.length === 0) return [];

    const [u, m] = await Promise.all([
      this.db.from("users").select("id, name").in("id", [...new Set(rows.map((r) => r.patient_id))]),
      this.db.from("consultation_messages").select("consultation_id, message, created_at")
        .in("consultation_id", rows.map((r) => r.id)).order("created_at", { ascending: false }).limit(500),
    ]);
    const nama = new Map(((u.data ?? []) as { id: string; name: string }[]).map((x) => [x.id, x.name]));
    const terakhir = new Map<string, { message: string; created_at: string }>();
    for (const x of (m.data ?? []) as { consultation_id: string; message: string; created_at: string }[]) {
      if (!terakhir.has(x.consultation_id)) terakhir.set(x.consultation_id, x);
    }
    return rows
      .map((r) => ({
        id: r.id, subject: r.subject, status: r.status, pasienNama: nama.get(r.patient_id) ?? "(pasien)",
        pesanTerakhir: terakhir.get(r.id)?.message ?? null, waktuTerakhir: terakhir.get(r.id)?.created_at ?? r.created_at,
      }))
      .sort((a, b) => b.waktuTerakhir.localeCompare(a.waktuTerakhir));
  }

  async detail(id: string): Promise<DetailKonsultasi | null> {
    const { data: k } = await this.db.from("consultations")
      .select("id, subject, status, patient_id, doctor_id").eq("id", id).maybeSingle();
    if (!k) return null;
    const [pesan, nama, profilDokter] = await Promise.all([
      this.db.from("consultation_messages").select("id, sender_id, message, created_at")
        .eq("consultation_id", id).order("created_at"),
      this.db.from("users").select("id, name").in("id", [k.patient_id, k.doctor_id]),
      this.db.from("doctor_profiles").select("nama_dokter").eq("user_id", k.doctor_id).maybeSingle(),
    ]);
    const peta = new Map(((nama.data ?? []) as { id: string; name: string }[]).map((x) => [x.id, x.name]));
    // Pasien tidak boleh membaca akun dokter; nama dokter diambil dari profil publiknya.
    if (!peta.has(k.doctor_id) && profilDokter.data?.nama_dokter) peta.set(k.doctor_id, profilDokter.data.nama_dokter as string);
    return {
      id: k.id, subject: k.subject, status: k.status, patientId: k.patient_id, doctorId: k.doctor_id,
      pasienNama: peta.get(k.patient_id) ?? "(pasien)", dokterNama: peta.get(k.doctor_id) ?? "Dokter",
      pesan: ((pesan.data ?? []) as { id: string; sender_id: string; message: string; created_at: string }[]).map((p) => ({
        id: p.id, senderId: p.sender_id, senderNama: peta.get(p.sender_id) ?? "(pengguna)", message: p.message, created_at: p.created_at,
      })),
    };
  }

  /** Pasien memulai konsultasi baru dengan dokter beserta pesan pertamanya. Mengembalikan id konsultasi. */
  async mulai(pasien: User, dokterId: string, subject: string, pesanAwal: string): Promise<string> {
    if (!pasien.can("konsultasi:mulai")) throw new DomainError("Hanya pasien yang dapat memulai konsultasi.");
    const judul = subject.trim(), isi = pesanAwal.trim();
    if (judul.length < 3) throw new DomainError("Topik konsultasi minimal 3 karakter.");
    if (judul.length > 120) throw new DomainError("Topik konsultasi maksimal 120 karakter.");
    if (!isi) throw new DomainError("Pesan tidak boleh kosong.");
    if (isi.length > MAKS_PESAN) throw new DomainError(`Pesan maksimal ${MAKS_PESAN} karakter.`);
    const { data, error } = await this.db.from("consultations")
      .insert({ patient_id: pasien.id, doctor_id: dokterId, subject: judul }).select("id").single();
    if (error || !data) throw new DomainError("Konsultasi gagal dibuat. Coba lagi.");
    const { error: e2 } = await this.db.from("consultation_messages").insert({ consultation_id: data.id, sender_id: pasien.id, message: isi });
    if (e2) throw new DomainError("Konsultasi dibuat, tetapi pesan pertama gagal terkirim. Kirim ulang dari halaman percakapan.");
    return data.id as string;
  }

  async kirim(user: User, konsultasiId: string, isi: string): Promise<void> {
    if (!this.bolehBerpesan(user)) throw new DomainError("Anda tidak berhak mengirim pesan konsultasi.");
    const teks = isi.trim();
    if (!teks) throw new DomainError("Pesan tidak boleh kosong.");
    if (teks.length > MAKS_PESAN) throw new DomainError(`Pesan maksimal ${MAKS_PESAN} karakter.`);
    const k = await this.detail(konsultasiId);
    if (!k) throw new DomainError("Konsultasi tidak ditemukan.");
    if (k.status !== "terbuka") throw new DomainError("Konsultasi ini sudah ditutup.");
    const { error } = await this.db.from("consultation_messages").insert({ consultation_id: konsultasiId, sender_id: user.id, message: teks });
    if (error) throw new DomainError("Pesan gagal dikirim.");
  }

  async tutup(user: User, konsultasiId: string): Promise<void> {
    if (!user.can("konsultasi:balas")) throw new DomainError("Hanya dokter yang dapat menutup konsultasi.");
    const { error } = await this.db.from("consultations").update({ status: "selesai" }).eq("id", konsultasiId);
    if (error) throw new DomainError("Gagal menutup konsultasi.");
  }
}
