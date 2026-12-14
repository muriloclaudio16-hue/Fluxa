import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { formatBRL } from "@/lib/format";
import { PREMIUM_MONTHLY_CENTS, PREMIUM_YEARLY_CENTS } from "@/lib/plans";

export const metadata: Metadata = { title: "Planos — Fluxa" };

export default function PlanosPage() {
  return (
    <>
      <SiteHeader />
      <main className="section">
        <div className="container">
          <h1>Planos simples, preço na frente</h1>
          <p className="lead muted">
            Comece grátis. Faça upgrade só quando o Fluxa estiver pagando o
            próprio custo na sua organização.
          </p>
          <div className="plans">
            <article className="card plan-card">
              <span className="badge">Grátis</span>
              <p className="plan-price">R$ 0</p>
              <p className="muted">Para sempre, sem cartão de crédito.</p>
              <ul>
                <li>Receitas, despesas e compras 1x ilimitadas</li>
                <li>1 cartão de crédito</li>
                <li>Parcelamentos e projeção de 3 meses</li>
                <li>Até 2 metas</li>
                <li>Dashboard do mês e % da renda comprometida</li>
              </ul>
              <Link className="btn btn-ghost" href="/criar-conta">
                Criar conta grátis
              </Link>
            </article>
            <article className="card plan-card featured">
              <span className="badge">Premium fundador</span>
              <p className="plan-price">
                {formatBRL(PREMIUM_YEARLY_CENTS)}
                <span className="small muted">/ano</span>
              </p>
              <p className="muted">
                Ou {formatBRL(PREMIUM_MONTHLY_CENTS)}/mês. Pix ou cartão.
                Garantia de 7 dias: desistiu, devolvemos o valor.
              </p>
              <ul>
                <li>Tudo do grátis</li>
                <li>Cartões ilimitados</li>
                <li>Previsão de comprometimento de 12 meses</li>
                <li>Metas ilimitadas</li>
                <li>Relatórios mensais/anuais e ranking de categorias</li>
                <li>Exportação dos seus dados</li>
              </ul>
              <Link className="btn btn-accent" href="/criar-conta">
                Começar e fazer upgrade
              </Link>
              <p className="muted small">
                Renovação automática no fim do período, cancelável a qualquer
                momento. Ao cancelar, o Premium segue até o fim do período já
                pago.
              </p>
            </article>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
