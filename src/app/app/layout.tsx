import Link from "next/link";
import { getSessionData } from "@/lib/data";
import { isPremium } from "@/lib/plans";
import { signOut } from "./actions";

const NAV = [
  ["/app", "Início"],
  ["/app/comecar", "Começar aqui"],
  ["/app/receitas", "Receitas"],
  ["/app/despesas", "Despesas"],
  ["/app/cartoes", "Cartões e parcelas"],
  ["/app/metas", "Metas"],
  ["/app/previsao", "Previsão"],
  ["/app/relatorios", "Relatórios"],
  ["/app/configuracoes", "Configurações"],
] as const;

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionData();
  const premium = isPremium(session.profile);
  return (
    <div className="app-shell">
      <aside className="app-nav">
        <Link className="logo" href="/">
          FLUXA<span>.</span>
        </Link>
        <p className="small">
          {session.configured
            ? (session.email ?? "")
            : "Modo demonstração (sem backend)"}{" "}
          <span className="badge">{premium ? "Premium" : "Grátis"}</span>
        </p>
        <nav aria-label="App">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
          {!premium ? <Link href="/app/upgrade">⭐ Virar Premium</Link> : null}
        </nav>
        {session.configured ? (
          <form action={signOut} style={{ marginTop: "1rem" }}>
            <button className="btn btn-ghost btn-sm" type="submit">
              Sair
            </button>
          </form>
        ) : null}
      </aside>
      <main className="app-main">
        {!session.configured ? (
          <p className="alert alert-info" role="status">
            <strong>Backend não configurado:</strong> você está vendo dados de
            exemplo, só para conhecer as telas. Para usar de verdade, o dono
            do Fluxa precisa configurar Supabase/Asaas seguindo o README do
            projeto. Nenhum dado digitado aqui é salvo.
          </p>
        ) : null}
        {children}
      </main>
    </div>
  );
}
