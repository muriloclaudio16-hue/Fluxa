import { NextResponse, type NextRequest } from "next/server";
import { siteUrl, supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") || "/app";
  if (code && supabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  const safeNext = next.startsWith("/") ? next : "/app";
  return NextResponse.redirect(`${siteUrl()}${safeNext}`);
}
