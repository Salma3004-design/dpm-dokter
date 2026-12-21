import { simpanTreatmentAction } from "@/app/actions/master";
import { AreaTeks, Centang, Isian, Pilihan, TautanTombol, Tombol } from "@/components/dashboard/ui";
import UnggahFoto from "@/components/dashboard/UnggahFoto";

export interface TreatmentForm {
  id: string; service_id: string; nama_treatment: string; deskripsi: string | null; manfaat: string | null;
  indikasi: string | null; prosedur: string | null; perhatian: string | null; harga: number | null; durasi_menit: number;
  gambar: string | null; is_active: boolean;
}

export default function FormTreatment({ awal, layanan }: { awal?: TreatmentForm; layanan: { id: string; nama_layanan: string }[] }) {
  return (
    <form action={simpanTreatmentAction} className="space-y-5">
      {awal && <input type="hidden" name="id" value={awal.id} />}
      <Isian label="Nama treatment" name="nama" required defaultValue={awal?.nama_treatment} />
      <Pilihan label="Layanan" name="layananId" required kosong="Pilih layanan…" defaultValue={awal?.service_id}
        opsi={layanan.map((l) => [l.id, l.nama_layanan])} />
      <AreaTeks label="Deskripsi" name="deskripsi" rows={3} defaultValue={awal?.deskripsi} />
      <AreaTeks label="Manfaat" name="manfaat" rows={3} defaultValue={awal?.manfaat} />
      <AreaTeks label="Cocok untuk (indikasi)" name="indikasi" rows={3} defaultValue={awal?.indikasi} />
      <AreaTeks label="Prosedur" name="prosedur" rows={3} defaultValue={awal?.prosedur} />
      <AreaTeks label="Hal yang perlu diperhatikan" name="perhatian" rows={3} defaultValue={awal?.perhatian}
        hint="Risiko, kontraindikasi, dan perawatan setelahnya. Mengubah manfaat, indikasi, prosedur, atau bagian ini akan mencabut validasi dokter." />
      <Isian label="Lama kunjungan (menit)" name="durasi" type="number" min={5} max={480} step={5} required defaultValue={awal?.durasi_menit ?? 40}
        hint="Dipakai untuk menghitung jam selesai dan mencegah jam bertabrakan. Treatment Aesthetic biasanya 40 menit, Acupuncture 30 menit." />
      <Isian label="Harga mulai dari (Rp, opsional)" name="harga" type="number" min={0} step={1000} defaultValue={awal?.harga ?? ""} />
      <div>
        <p className="text-sm font-medium text-sage-900">Foto treatment (opsional)</p>
        <div className="mt-2">
          <UnggahFoto nama="foto" maks={1} denganCaption={false} folder="treatment" awal={awal?.gambar ? [{ url: awal.gambar, caption: "" }] : []} />
        </div>
      </div>
      <Centang label="Tampilkan di website" name="aktif" defaultChecked={awal?.is_active ?? true} />
      <div className="flex gap-3"><Tombol>Simpan treatment</Tombol><TautanTombol href="/dashboard/admin/treatment" varian="garis">Batal</TautanTombol></div>
    </form>
  );
}
