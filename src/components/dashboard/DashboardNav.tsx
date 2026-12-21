"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function DashboardNav({ items, akar, lencana = {} }: { items: { href: string; label: string }[]; akar: string; lencana?: Record<string, number> }) {
  const pathname = usePathname();
  const aktif = (href: string) => (href === akar ? pathname === akar : pathname.startsWith(href));
  return (
    <nav aria-label="Menu dashboard" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-4 lg:pb-0">
      {items.map((m) => (
        <Link key={m.href} href={m.href} aria-current={aktif(m.href) ? "page" : undefined}
          className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm transition-colors ${aktif(m.href) ? "bg-sage-300 text-sage-900" : "text-sage-100 hover:bg-sage-700"}`}>
          {m.label}
          {(lencana[m.href] ?? 0) > 0 && (
            <span className="ml-2 rounded-full bg-peach px-2 py-0.5 text-xs font-semibold text-sage-900" aria-label={`${lencana[m.href]} belum dibaca`}>{lencana[m.href]}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
