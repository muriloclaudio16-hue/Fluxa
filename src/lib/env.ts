export function supabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function asaasConfigured(): boolean {
  return Boolean(process.env.ASAAS_API_KEY);
}

export function siteUrl(): string {
  // NEXT_PUBLIC_SITE_URL é o endereço oficial (subdomínio da Netlify no
  // lançamento custo zero; domínio próprio depois). Sem ela, usa a URL que
  // a própria Netlify injeta no deploy (URL) para os redirecionamentos de
  // auth/checkout não caírem em localhost em produção.
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "";
  return configured.replace(/\/$/, "") || "http://localhost:3000";
}

export function supportEmail(): string {
  return process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "suporte@seudominio.com.br";
}
