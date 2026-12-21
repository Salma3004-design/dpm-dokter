"use client";

import Link from "next/link";
import { useActionState } from "react";
import { masukAction, type FormState } from "@/app/actions/auth";
import { Field } from "./Field";
import { SubmitButton } from "./SubmitButton";

export default function FormMasuk({ next, info }: { next?: string; info?: string }) {
  const [state, aksi] = useActionState<FormState, FormData>(masukAction, {});
  return (
    <form action={aksi} className="space-y-5" noValidate>
      {info && <p role="status" className="rounded-xl bg-sage-100 p-4 text-sm text-sage-900">{info}</p>}
      {state.galat && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-900">{state.galat}</p>}
      {next && <input type="hidden" name="next" value={next} />}
      <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email"
        defaultValue={state.nilai?.email} error={state.kolom?.email} />
      <Field id="password" label="Kata sandi" type="password" autoComplete="current-password" error={state.kolom?.password} />
      <SubmitButton menunggu="Memproses…">Masuk</SubmitButton>
      <p className="text-center text-sm text-sage-800">
        Belum punya akun? <Link href={next ? `/daftar?next=${encodeURIComponent(next)}` : "/daftar"} className="font-medium underline underline-offset-4">Daftar sebagai pasien</Link>
      </p>
    </form>
  );
}
