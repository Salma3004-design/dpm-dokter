"use client";

import { useActionState } from "react";
import { simpanEdukasiAction, type EdukasiState } from "@/app/actions/edukasi";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { AreaTeks, Isian, Pilihan, TautanTombol } from "@/components/dashboard/ui";
import UnggahFoto from "@/components/dashboard/UnggahFoto";
import { MAKS_FOTO, type EdukasiDetail } from "@/services/EdukasiService";

export default function EdukasiForm({ awal, kembaliHref }: { awal?: EdukasiDetail; kembaliHref: string }) {
  const [state, aksi] = useActionState<EdukasiState, FormData>(simpanEdukasiAction, {});
  const n = state.nilai;

  return (
    <form action={aksi} className="space-y-6">
      {state.galat && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-900">{state.galat}</p>}
      {awal && <input type="hidden" name="id" value={awal.id} />}

      <Isian label="Judul" name="judul" required defaultValue={n?.judul ?? awal?.judul}
        hint="Tampil sebagai judul di daftar edukasi." />

      <div>
        <p className="block text-sm font-medium text-sage-900">Foto <span className="text-red-800">*</span></p>
        <p className="mt-1 text-sm text-sage-700">Unggah minimal satu foto. Foto pertama menjadi sampul. Tiap foto boleh diberi caption.</p>
        <div className="mt-3"><UnggahFoto nama="foto" maks={MAKS_FOTO} buatThumb awal={n?.foto ?? awal?.foto ?? []} /></div>
      </div>

      <AreaTeks label="Isi / caption (opsional)" name="isi" rows={5} defaultValue={n?.isi ?? awal?.isi_artikel}
        hint="Keterangan tambahan untuk seluruh foto. Boleh dikosongkan." />

      <Pilihan label="Status" name="status" defaultValue={n?.status ?? awal?.status ?? "draft"}
        opsi={[["draft", "Draf (belum tampil di website)"], ["published", "Terbitkan (tampil di website)"]]} />

      <div className="flex flex-wrap items-center gap-3">
        <div><SubmitButton menunggu="Menyimpan…">Simpan edukasi</SubmitButton></div>
        <TautanTombol href={kembaliHref} varian="garis">Batal</TautanTombol>
      </div>
    </form>
  );
}
