import Link from "next/link";
import { inisial } from "@/lib/format";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

const VARIAN = {
  primary: "bg-sage-700 text-white hover:bg-sage-800",
  peach: "bg-peach text-sage-900 hover:bg-peach-dark",
  light: "border border-sage-300 text-sage-50 hover:bg-sage-600",
  outline: "border border-sage-700 text-sage-800 hover:bg-sage-100",
} as const;

export function ButtonLink({
  href, variant = "primary", children, external = false,
}: { href: string; variant?: keyof typeof VARIAN; children: React.ReactNode; external?: boolean }) {
  const cls = `inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition-colors ${VARIAN[variant]}`;
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>
    : <Link href={href} className={cls}>{children}</Link>;
}

/** Judul halaman/bagian: rata kiri, dengan satu kalimat pengantar opsional. */
export function SectionHeading({ title, children, light = false }: { title: string; children?: React.ReactNode; light?: boolean }) {
  return (
    <div className="max-w-2xl">
      <h2 className={`text-3xl sm:text-4xl ${light ? "text-sage-50" : "text-sage-800"}`}>{title}</h2>
      {children && <p className={`mt-3 text-lg ${light ? "text-sage-100" : "text-sage-700"}`}>{children}</p>}
    </div>
  );
}

/** Ilustrasi dedaunan satu warna (dua tingkat opasitas). Warna mengikuti `text-*` pada className. */
export function LeafSpray({ className = "" }: { className?: string }) {
  const titik = Array.from({ length: 9 }, (_, i) => {
    const t = 0.1 + i * 0.1;
    const x = (1 - t) ** 2 * 200 + 2 * (1 - t) * t * 165 + t ** 2 * 225;
    const y = (1 - t) ** 2 * 490 + 2 * (1 - t) * t * 250 + t ** 2 * 30;
    return { x, y, s: 1.15 - t * 0.6, i };
  });
  return (
    <svg viewBox="0 0 400 500" aria-hidden="true" className={className} fill="currentColor">
      <path d="M200 490 Q165 250 225 30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".7" />
      {titik.map(({ x, y, s, i }) => (
        <g key={i}>
          <ellipse cx={x - 38 * s} cy={y - 8 * s} rx={52 * s} ry={19 * s} transform={`rotate(38 ${x - 38 * s} ${y - 8 * s})`} opacity={i % 2 ? 0.5 : 0.85} />
          <ellipse cx={x + 38 * s} cy={y - 8 * s} rx={52 * s} ry={19 * s} transform={`rotate(-38 ${x + 38 * s} ${y - 8 * s})`} opacity={i % 2 ? 0.85 : 0.5} />
        </g>
      ))}
      <ellipse cx="228" cy="22" rx="14" ry="30" transform="rotate(8 228 22)" opacity=".85" />
    </svg>
  );
}

/** Potret berbentuk lengkung. Memakai foto bila ada, jika tidak memakai inisial. */
export function Portrait({ nama, foto, className = "" }: { nama: string; foto?: string | null; className?: string }) {
  return (
    <div className={`flex aspect-[4/5] w-full max-w-xs items-center justify-center overflow-hidden rounded-t-full rounded-b-[2rem] bg-sage-300 ${className}`}>
      {foto
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={foto} alt={`Foto ${nama}`} width={900} height={1124} className="h-full w-full object-cover object-top" />
        : <span aria-hidden="true" className="font-display text-7xl text-sage-700">{inisial(nama)}</span>}
    </div>
  );
}

export function Badge({ children }: { children: React.ReactNode }) {
  return <span className="inline-block rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-700">{children}</span>;
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="mt-8 rounded-2xl border border-dashed border-sage-300 bg-sage-50 p-8 text-sage-700">{children}</p>;
}
