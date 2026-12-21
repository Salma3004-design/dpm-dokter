import { NextResponse } from "next/server";
import { createAnonClient } from "@/lib/supabase/anon";

export const dynamic = "force-dynamic";

/**
 * Cek kesehatan sederhana (tidak membuka data apa pun). Juga dipanggil terjadwal setiap hari lewat
 * Vercel Cron (vercel.json) agar project Supabase paket gratis tidak di-pause karena tidak aktif.
 */
export async function GET() {
  try {
    const { error } = await createAnonClient().from("site_settings").select("key").limit(1);
    if (error) throw error;
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
