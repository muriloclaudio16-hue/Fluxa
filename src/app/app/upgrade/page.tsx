import Link from "next/link";
import { Feedback } from "@/components/chrome";
import { getSessionData } from "@/lib/data";
import { asaasConfigured } from "@/lib/env";
import { formatBRL } from "@/lib/format";
import {
  PREMIUM_MONTHLY_CENTS,
  PREMIUM_YEARLY_CENTS,
  isPremium,
} from "@/lib/plans";

export default async function UpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionData();
  const premium = isPremium(session.profile);

  return (
    <>
      <h1>Fluxa Premium fundador</h1>
      <Feedback searchParams={params} />
      {premium ? (
        <div className="card">
          <span className="badge">Você já é Premium</span>
          <p>
            Aproveite cartões e metas ilimitados, previsão de 12 meses,
            relatórios e exportação.
            {session.profile?.premium_until
              ? ` Período atual até ${new Date(session.profile.premium_until).toLocaleDateString("pt-BR")}.`
              : ""}
          </p>
          <Link className="btn btn-ghost" href="/app/configuracoes">
            Gerenciar assinatura
          </Link>
        </div>
      ) : (
        <>
          <div className="plans">
            <article className="card plan-card featured">
              <span className="badge">Anual — recomendado</span>
              <p className="plan-price">
                {formatBRL(PREMIUM_YEARLY_CENTS)}
                <span className="small muted">/ano</span>
              </p>
              <p className="muted">
                Equivale a {formatBRL(Math.round(PREMIUM_YEARLY_CENTS / 12))}
                /mês. Pix ou cartão.
              </p>
              <ul>
                <li>Cartões e metas ilimitados</li>
                <li>Previsão de 12 meses</li>
                <li>Relatórios e ranking de categorias</li>
                <li>Exportação dos seus dados</li>
              </ul>
            </article>
            <article className="card plan-card">
              <span className="badge">Mensal</span>
              <p className="plan-price">
                {formatBRL(PREMIUM_MONTHLY_CENTS)}
                <span className="small muted">/mês</span>
              </p>
              <p className="muted">Mesmos recursos, cobrado todo mês.</p>
              <ul>
                <li>Cartões e metas ilimitados</li>
                <li>Previsão de 12 meses</li>
                <li>Relatórios e ranking de categorias</li>
                <li>Exportação dos seus dados</li>
              </ul>
            </article>
          </div>

          <form
            action="/api/checkout"
            method="post"
            className="card"
            style={{ marginTop: "1.5rem" }}
          >
            <h2 style={{ marginTop: 0 }}>Assinar</h2>
            {!asaasConfigured() ? (
              <p className="alert alert-info">
                Pagamento ainda não configurado pelo dono do Fluxa. O botão
                abaixo não cobra nada até a conta do meio de pagamento ser
                conectada (veja o README).
              </p>
            ) : null}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cycle">Plano</label>
                <select id="cycle" name="cycle" defaultValue="yearly">
                  <option value="yearly">
                    Anual — {formatBRL(PREMIUM_YEARLY_CENTS)}/ano
                  </option>
                  <option value="monthly">
                    Mensal — {formatBRL(PREMIUM_MONTHLY_CENTS)}/mês
                  </option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="name">Nome completo</label>
                <input
                  id="name"
                  name="name"
                  autoComplete="name"
                  required
                  defaultValue={session.profile?.name ?? ""}
                />
              </div>
              <div className="field">
                <label htmlFor="cpf_cnpj">CPF ou CNPJ (para a cobrança)</label>
                <input
                  id="cpf_cnpj"
                  name="cpf_cnpj"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  placeholder="Somente números"
                />
                <p className="muted small">
                  Enviado só ao meio de pagamento para emitir a cobrança. Não
                  guardamos esse dado no Fluxa.
                </p>
              </div>
            </div>
            <button className="btn btn-accent" type="submit">
              Ir para pagamento seguro
            </button>
            <p className="muted small">
              Você será redirecionado à página do meio de pagamento (Asaas)
              para pagar com Pix ou cartão. Renovação automática ao fim do
              período, cancelável quando quiser em Configurações — o Premium
              continua até o fim do período já pago. Garantia de 7 dias: se
              desistir nesse prazo, peça reembolso integral pelo suporte.
            </p>
          </form>
        </>
      )}
    </>
  );
}
