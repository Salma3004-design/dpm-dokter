"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface FotoForm { url: string; thumb?: string; caption: string }

async function ubahUkuran(bmp: ImageBitmap, sisiMaks: number, kualitas: number): Promise<Blob> {
  const skala = Math.min(1, sisiMaks / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * skala), h = Math.round(bmp.height * skala);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan foto.");
  ctx.drawImage(bmp, 0, 0, w, h);
  return new Promise((res, rej) => canvas.toBlob((x) => (x ? res(x) : rej(new Error("Gagal memproses foto."))), "image/jpeg", kualitas));
}

/** Memperkecil foto di browser: versi penuh (sisi terpanjang maks 1800px) dan, bila diminta, thumbnail 600px. */
async function buatVersi(file: File, buatThumb: boolean): Promise<{ penuh: Blob; thumb?: Blob }> {
  const bmp = await createImageBitmap(file);
  try {
    const penuh = await ubahUkuran(bmp, 1800, 0.82);
    const thumb = buatThumb ? await ubahUkuran(bmp, 600, 0.75) : undefined;
    return { penuh, thumb };
  } finally {
    bmp.close();
  }
}

/**
 * Unggah banyak foto langsung dari browser ke penyimpanan Supabase (tidak lewat server,
 * jadi aman dari batas ukuran permintaan). Nilai akhir dikirim form sebagai JSON di input tersembunyi.
 */
export default function UnggahFoto({ nama = "foto", awal = [], maks = 20, denganCaption = true, folder = "edukasi", buatThumb = false }: {
  nama?: string; awal?: FotoForm[]; maks?: number; denganCaption?: boolean; folder?: string; buatThumb?: boolean;
}) {
  const [foto, setFoto] = useState<FotoForm[]>(awal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    if (foto.length + files.length > maks) { setGalat(`Maksimal ${maks} foto.`); return; }
    setSibuk(true); setGalat("");
    const db = createClient();
    const baru: FotoForm[] = [];
    try {
      for (const f of files) {
        if (!f.type.startsWith("image/")) throw new Error("Hanya berkas gambar yang boleh diunggah.");
        const { penuh, thumb } = await buatVersi(f, buatThumb);
        const dasar = `${folder}/${crypto.randomUUID()}`;
        const naik = async (path: string, blob: Blob) => {
          const { error } = await db.storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
          if (error) throw new Error("Gagal mengunggah foto. Pastikan Anda masih login.");
          return db.storage.from("media").getPublicUrl(path).data.publicUrl;
        };
        const url = await naik(`${dasar}.jpg`, penuh);
        const thumbUrl = thumb ? await naik(`${dasar}-thumb.jpg`, thumb) : undefined;
        baru.push({ url, thumb: thumbUrl, caption: "" });
      }
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      if (baru.length) setFoto((x) => [...x, ...baru]);
      setSibuk(false);
    }
  }

  const ubah = (i: number, caption: string) => setFoto((x) => x.map((f, n) => (n === i ? { ...f, caption } : f)));
  const hapus = (i: number) => setFoto((x) => x.filter((_, n) => n !== i));
  const geser = (i: number, d: -1 | 1) => setFoto((x) => {
    const y = [...x]; const j = i + d;
    if (j < 0 || j >= y.length) return y;
    [y[i], y[j]] = [y[j], y[i]];
    return y;
  });

  return (
    <div>
      <input type="hidden" name={nama} value={JSON.stringify(foto)} />
      {foto.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {foto.map((f, i) => (
            <li key={f.url} className="rounded-xl border border-sage-200 bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.thumb ?? f.url} alt="" className="h-40 w-full rounded-lg object-cover" />
              {denganCaption && (
                <input type="text" value={f.caption} maxLength={200} onChange={(e: React.ChangeEvent<HTMLInputElement>) => ubah(i, e.target.value)}
                  placeholder="Caption (opsional)" aria-label={`Caption foto ${i + 1}`}
                  className="mt-2 w-full rounded-lg border border-sage-300 px-3 py-2 text-sm" />
              )}
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-sage-700">{i === 0 ? "Foto utama" : `Foto ${i + 1}`}</span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => geser(i, -1)} disabled={i === 0} aria-label="Geser ke depan" className="rounded px-2 py-1 hover:bg-sage-100 disabled:opacity-30">←</button>
                  <button type="button" onClick={() => geser(i, 1)} disabled={i === foto.length - 1} aria-label="Geser ke belakang" className="rounded px-2 py-1 hover:bg-sage-100 disabled:opacity-30">→</button>
                  <button type="button" onClick={() => hapus(i)} className="rounded px-2 py-1 text-red-900 hover:bg-red-50">Hapus</button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={maks > 1} onChange={pilih} className="sr-only" id={`${nama}-berkas`} />
      <label htmlFor={`${nama}-berkas`}
        className={`mt-3 inline-flex cursor-pointer items-center rounded-full border border-sage-700 px-5 py-2.5 text-sm font-semibold text-sage-800 hover:bg-sage-100 ${sibuk || foto.length >= maks ? "pointer-events-none opacity-50" : ""}`}>
        {sibuk ? "Mengunggah…" : foto.length ? "Tambah foto" : "Pilih foto"}
      </label>
      <p className="mt-2 text-sm text-sage-700">Foto pertama menjadi foto utama. Maksimal {maks} foto; ukuran diperkecil otomatis.</p>
      {galat && <p role="alert" className="mt-2 text-sm text-red-900">{galat}</p>}
    </div>
  );
}
