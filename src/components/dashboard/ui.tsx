import Link from "next/link";
import type { StatusReservasi } from "@/domain/enums";

export const kartu = "rounded-2xl border border-sage-200 bg-white p-6";
const inputCls = "mt-1 w-full rounded-xl border border-sage-300 bg-white px-4 py-2.5 text-ink placeholder:text-sage-400";
export const thCls = "px-4 py-3 text-left text-sm font-medium text-sage-800";
export const tdCls = "px-4 py-3 align-top text-sm text-sage-900";

export function PageHeader({ judul, deskripsi, children }: { judul: string; deskripsi?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl text-sage-800 sm:text-4xl">{judul}</h1>
        {deskripsi && <p className="mt-1 max-w-2xl text-sage-700">{deskripsi}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Flash({ ok, galat }: { ok?: string; galat?: string }) {
  if (!ok && !galat) return null;
  return galat
    ? <p role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-900">{galat}</p>
    : <p role="status" className="mb-6 rounded-xl bg-sage-100 p-4 text-sm text-sage-900">{ok}</p>;
}

const WARNA: Record<StatusReservasi, string> = {
  menunggu: "bg-amber-100 text-amber-900", disetujui: "bg-sage-200 text-sage-900",
  ditolak: "bg-red-100 text-red-900", selesai: "bg-sage-700 text-white", dibatalkan: "bg-stone-200 text-stone-800",
};
export const LABEL_STATUS: Record<StatusReservasi, string> = {
  menunggu: "Menunggu", disetujui: "Disetujui", ditolak: "Ditolak", selesai: "Selesai", dibatalkan: "Dibatalkan",
};
export function StatusBadge({ status }: { status: StatusReservasi }) {
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${WARNA[status]}`}>{LABEL_STATUS[status]}</span>;
}

export function Isian({ label, name, type = "text", defaultValue, required, hint, placeholder, min, max, step }: {
  label: string; name: string; type?: string; defaultValue?: string | number | null; required?: boolean;
  hint?: string; placeholder?: string; min?: number | string; max?: number | string; step?: number | string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-sage-900">{label}{required && <span className="text-red-800"> *</span>}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder}
        min={min} max={max} step={step} className={inputCls} />
      {hint && <p className="mt-1 text-sm text-sage-700">{hint}</p>}
    </div>
  );
}

export function AreaTeks({ label, name, defaultValue, rows = 4, required, hint }: {
  label: string; name: string; defaultValue?: string | null; rows?: number; required?: boolean; hint?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-sage-900">{label}{required && <span className="text-red-800"> *</span>}</label>
      <textarea id={name} name={name} rows={rows} defaultValue={defaultValue ?? ""} required={required} className={inputCls} />
      {hint && <p className="mt-1 text-sm text-sage-700">{hint}</p>}
    </div>
  );
}

export function Pilihan({ label, name, opsi, defaultValue, required, kosong }: {
  label: string; name: string; opsi: [string, string][]; defaultValue?: string | null; required?: boolean; kosong?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-sage-900">{label}{required && <span className="text-red-800"> *</span>}</label>
      <select id={name} name={name} defaultValue={defaultValue ?? ""} required={required} className={inputCls}>
        {kosong !== undefined && <option value="">{kosong}</option>}
        {opsi.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

export function Centang({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm text-sage-900">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 accent-sage-700" /> {label}
    </label>
  );
}

const VARIAN = {
  utama: "bg-sage-700 text-white hover:bg-sage-800",
  garis: "border border-sage-700 text-sage-800 hover:bg-sage-100",
  bahaya: "border border-red-800 text-red-900 hover:bg-red-50",
} as const;
export function Tombol({ children, varian = "utama", formAction }: {
  children: React.ReactNode; varian?: keyof typeof VARIAN; formAction?: (fd: FormData) => void | Promise<void>;
}) {
  return (
    <button type="submit" formAction={formAction}
      className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${VARIAN[varian]}`}>
      {children}
    </button>
  );
}

export function TautanTombol({ href, children, varian = "utama" }: { href: string; children: React.ReactNode; varian?: keyof typeof VARIAN }) {
  return <Link href={href} className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${VARIAN[varian]}`}>{children}</Link>;
}

export function Chip({ href, aktif, children }: { href: string; aktif: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`rounded-full px-4 py-2 text-sm transition-colors ${aktif ? "bg-sage-700 text-white" : "bg-sage-100 text-sage-800 hover:bg-sage-200"}`}>
      {children}
    </Link>
  );
}

export function Kosong({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-sage-300 p-8 text-sage-700">{children}</p>;
}
