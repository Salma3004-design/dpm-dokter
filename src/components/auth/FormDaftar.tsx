"use client";

import Link from "next/link";
import { useActionState } from "react";
import { daftarAction, type FormState } from "@/app/actions/auth";
import { Field } from "./Field";
import { SubmitButton } from "./SubmitButton";

export default function FormDaftar({ next }: { next?: string }) {
  const [state, aksi] = useActionState<FormState, FormData>(daftarAction, {});

  if (state.sukses) {
    return (
      <div role="status" className="rounded-2xl bg-sage-100 p-8 text-sage-900">
        <h2 className="text-2xl">Pendaftaran berhasil</h2>
        <p className="mt-2">{state.sukses}</p>
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="mt-6 inline-block rounded-full bg-sage-700 px-6 py-3 text-sm font-semibold text-white hover:bg-sage-800">Ke halaman masuk</Link>
      </div>
    );
  }

  return (
    <form action={aksi} className="space-y-5" noValidate>
      {state.galat && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-900">{state.galat}</p>}
      {next && <input type="hidden" name="next" value={next} />}
      <Field id="nama" label="Nama lengkap" autoComplete="name" defaultValue={state.nilai?.nama} error={state.kolom?.nama} />
      <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" defaultValue={state.nilai?.email} error={state.kolom?.email} />
      <Field id="nomorWhatsapp" label="Nomor WhatsApp" type="tel" autoComplete="tel" inputMode="tel"
        hint="Dipakai admin untuk mengonfirmasi jadwal Anda. Contoh: 081234567890"
        defaultValue={state.nilai?.nomorWhatsapp} error={state.kolom?.nomorWhatsapp} />
      <Field id="password" label="Kata sandi" type="password" autoComplete="new-password"
        hint="Minimal 8 karakter, berisi huruf dan angka." error={state.kolom?.password} />
      <Field id="konfirmasi" label="Ulangi kata sandi" type="password" autoComplete="new-password" error={state.kolom?.konfirmasi} />
      <SubmitButton menunggu="Mendaftarkan…">Daftar</SubmitButton>
      <p className="text-center text-sm text-sage-800">
        Sudah punya akun? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium underline underline-offset-4">Masuk</Link>
      </p>
    </form>
  );
}
