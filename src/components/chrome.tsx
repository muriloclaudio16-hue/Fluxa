import Link from "next/link";
import { supportEmail } from "@/lib/env";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container">
        <Link className="logo" href="/">
          FLUXA<span>.</span>
        </Link>
        <nav className="site-nav" aria-label="Principal">
          <Link href="/#como-funciona">Como funciona</Link>
          <Link href="/planos">Planos</Link>
          <Link href="/entrar">Entrar</Link>
          <Link className="btn btn-accent btn-sm" href="/criar-conta">
            Criar conta grátis
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const email = supportEmail();
  const company = process.env.NEXT_PUBLIC_COMPANY_NAME;
  const document = process.env.NEXT_PUBLIC_COMPANY_DOCUMENT;
  return (
    <footer className="site-footer">
      <div className="container">
        <p>
          <strong>FLUXA</strong> — seu dinheiro em movimento.
        </p>
        <nav aria-label="Rodapé">
          <Link href="/planos">Planos</Link>
          <Link href="/termos">Termos de uso</Link>
          <Link href="/privacidade">Privacidade</Link>
          <a href={`mailto:${email}`}>Suporte: {email}</a>
        </nav>
        <p className="muted small">
          {company ? `${company}${document ? ` · ${document}` : ""}. ` : ""}
          O Fluxa é uma ferramenta de organização e previsão financeira. Ele
          não promete quitar dívidas, aumentar score nem substituir
          orientação financeira profissional. Limites livres de cartão são
          estimativas a partir dos seus lançamentos — confira sempre no seu
          banco.
        </p>
      </div>
    </footer>
  );
}

export function Feedback({
  searchParams,
}: {
  searchParams: { erro?: string; ok?: string };
}) {
  return (
    <>
      {searchParams.erro ? (
        <p className="alert alert-error" role="alert">
          {searchParams.erro}
        </p>
      ) : null}
      {searchParams.ok ? (
        <p className="alert alert-ok" role="status">
          {searchParams.ok}
        </p>
      ) : null}
    </>
  );
}
