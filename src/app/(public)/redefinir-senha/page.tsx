import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { supabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Nova senha — Fluxa" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="auth-wrap card">
        <Suspense>
          <AuthForm mode="reset" configured={supabaseConfigured()} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
