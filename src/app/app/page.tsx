import Link from "next/link";
import { EmptyState, MonthSelector, ProgressBar, Stat } from "@/components/app-ui";
import { Feedback } from "@/components/chrome";
import { getSessionData } from "@/lib/data";
import {
  currentMonthKey,
  dashboardSummary,
  goalProgress,
  isValidMonthKey,
  monthLabel,
} from "@/lib/finance";
import { formatBRL, formatPercent } from "@/lib/format";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; erro?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const monthKey = isValidMonthKey(params.mes) ? params.mes : currentMonthKey();
  const session = await getSessionData();
  const s = dashboardSummary(session.data, monthKey);
  const isEmpty =
    session.data.incomes.length === 0 &&
    session.data.expenses.length === 0 &&
    session.data.cards.length === 0;

  return (
    <>
      <div className="app-topbar">
        <div>
          <h1 style={{ margin: 0 }}>Seu dinheiro em movimento</h1>
          <p className="muted" style={{ margin: 0 }}>
            Visão de {monthLabel(monthKey)}
          </p>
        </div>
        <MonthSelector monthKey={monthKey} action="/app" />
      </div>
      <Feedback searchParams={params} />

      {isEmpty ? (
        <EmptyState
          title="Vamos montar seu primeiro mês"
          href="/app/comecar"
          cta="Começar passo a passo"
        >
          Cadastre seus cartões, lance receitas e despesas e registre
          parcelamentos. Em poucos minutos você vê quanto da renda já está
          comprometida.
        </EmptyState>
      ) : (
        <>
          <section className="stats" aria-label="Resumo do mês">
            <Stat
              label="Receitas do mês"
              value={formatBRL(s.incomeReceivedCents)}
              hint={
                s.incomePendingCents > 0
                  ? `+ ${formatBRL(s.incomePendingCents)} pendentes`
                  : "Somente receitas recebidas"
              }
            />
            <Stat
              label="Despesas e compromissos"
              value={formatBRL(s.commitmentsCents)}
              hint="Contas + faturas + parcelas fora de cartão"
            />
            <Stat
              label="Saldo projetado"
              value={formatBRL(s.projectedBalanceCents)}
              tone={s.projectedBalanceCents >= 0 ? "positive" : "negative"}
              hint="Receitas recebidas − compromissos"
            />
            <Stat
              label="Renda comprometida"
              value={formatPercent(s.incomeCommittedRatio)}
              hint={
                s.incomeReceivedCents === 0
                  ? "Lance uma receita recebida para calcular"
                  : "Compromissos ÷ receitas do mês"
              }
            />
            <Stat
              label="Faturas de cartão"
              value={formatBRL(s.cardInvoicesCents)}
              hint="Compras 1x + parcela do mês nos cartões"
            />
            <Stat
              label="Contas pendentes"
              value={formatBRL(s.pendingBillsCents)}
              hint="Despesas pendentes do mês"
            />
            <Stat
              label="Guardado no mês (metas)"
              value={formatBRL(s.savedThisMonthCents)}
            />
            <Stat
              label="Resultado de caixa acumulado"
              value={formatBRL(s.cashAccumulatedCents)}
              tone={s.cashAccumulatedCents >= 0 ? "positive" : "negative"}
              hint="Sem saldo inicial, até o fim do mês selecionado"
            />
          </section>

          <section style={{ marginTop: "2rem" }}>
            <h2>Faturas e limites estimados</h2>
            {s.cardSummaries.length === 0 ? (
              <EmptyState title="Nenhum cartão cadastrado" href="/app/cartoes" cta="Cadastrar cartão">
                Cadastre seu cartão para prever fatura e limite livre.
              </EmptyState>
            ) : (
              <div className="list">
                {s.cardSummaries.map((c) => (
                  <article className="list-item" key={c.card.id}>
                    <div style={{ minWidth: 220, flex: 1 }}>
                      <strong>{c.card.name}</strong>
                      <div className="meta">
                        Fatura de {monthLabel(monthKey)}:{" "}
                        {formatBRL(c.invoiceCents)} · Parcelas futuras:{" "}
                        {formatBRL(c.futureInstallmentsCents)} · Limite livre
                        estimado: {formatBRL(c.freeLimitCents)} (
                        {formatPercent(c.committedRatio)} comprometido)
                      </div>
                      <ProgressBar ratio={c.committedRatio ?? 0} />
                    </div>
                    <Link className="btn btn-ghost btn-sm" href="/app/cartoes">
                      Detalhes
                    </Link>
                  </article>
                ))}
              </div>
            )}
            <p className="muted small">
              Limite livre é uma estimativa a partir dos seus lançamentos e
              não substitui o limite informado pelo banco.
            </p>
          </section>

          <section style={{ marginTop: "2rem" }}>
            <h2>Metas</h2>
            {session.data.goals.length === 0 ? (
              <EmptyState title="Nenhuma meta ainda" href="/app/metas" cta="Criar meta">
                Reserva de emergência, viagem, entrada do carro…
              </EmptyState>
            ) : (
              <div className="list">
                {session.data.goals.map((goal) => (
                  <article className="list-item" key={goal.id}>
                    <div style={{ minWidth: 220, flex: 1 }}>
                      <strong>{goal.name}</strong>
                      <div className="meta">
                        {formatBRL(goal.saved_cents)} de{" "}
                        {formatBRL(goal.target_cents)} ·{" "}
                        {formatPercent(goalProgress(goal))}
                      </div>
                      <ProgressBar ratio={goalProgress(goal)} />
                    </div>
                    <Link className="btn btn-ghost btn-sm" href="/app/metas">
                      Guardar
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>

          <p style={{ marginTop: "2rem" }}>
            <Link className="btn btn-accent" href="/app/previsao">
              Ver previsão dos próximos meses
            </Link>
          </p>
        </>
      )}
    </>
  );
}
