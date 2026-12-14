import Link from "next/link";
import { EmptyState, MonthSelector, ProgressBar } from "@/components/app-ui";
import { Feedback } from "@/components/chrome";
import { getSessionData } from "@/lib/data";
import {
  cardSummary,
  currentMonthKey,
  installmentAmounts,
  installmentForMonth,
  installmentStatusForMonth,
  isValidMonthKey,
  monthLabel,
  nextDueDate,
  remainingBalance,
  remainingInstallments,
} from "@/lib/finance";
import { centsToInput, formatBRL, formatPercent } from "@/lib/format";
import { PLAN_LIMITS, effectivePlan } from "@/lib/plans";
import { EXPENSE_CATEGORIES, INSTALLMENT_PAYMENT_METHODS } from "@/lib/types";
import {
  deleteCard,
  deleteCardPurchase,
  deleteInstallmentPlan,
  saveCard,
  saveCardPurchase,
  saveInstallmentPlan,
  updatePaidCount,
} from "../actions";

export default async function CartoesPage({
  searchParams,
}: {
  searchParams: Promise<{
    erro?: string;
    ok?: string;
    mes?: string;
    editarCartao?: string;
    editarCompra?: string;
    editarPlano?: string;
  }>;
}) {
  const params = await searchParams;
  const monthKey = isValidMonthKey(params.mes) ? params.mes : currentMonthKey();
  const session = await getSessionData();
  const { data } = session;
  const limits = PLAN_LIMITS[effectivePlan(session.profile)];
  const editingCard = data.cards.find((c) => c.id === params.editarCartao);
  const editingPurchase = data.cardPurchases.find(
    (p) => p.id === params.editarCompra,
  );
  const editingPlan = data.installmentPlans.find(
    (p) => p.id === params.editarPlano,
  );
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <div className="app-topbar">
        <div>
          <h1 style={{ margin: 0 }}>Cartões e parcelas</h1>
          <p className="muted" style={{ margin: 0 }}>
            Regra de ouro: cada gasto uma única vez. À vista no cartão =
            compras 1x. Em 2x ou mais = parcelamentos.
          </p>
        </div>
        <MonthSelector monthKey={monthKey} action="/app/cartoes" />
      </div>
      <Feedback searchParams={params} />

      <section>
        <h2>Meus cartões</h2>
        {data.cards.length === 0 ? (
          <EmptyState title="Nenhum cartão cadastrado">
            Cadastre limite, fechamento e vencimento para o Fluxa prever
            fatura e limite livre.
          </EmptyState>
        ) : (
          <div className="list">
            {data.cards.map((card) => {
              const s = cardSummary(
                card,
                data.cardPurchases,
                data.installmentPlans,
                monthKey,
              );
              return (
                <article className="list-item" key={card.id}>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <strong>{card.name}</strong>
                    {card.bank ? <span className="muted"> · {card.bank}</span> : null}
                    <div className="meta">
                      Limite {formatBRL(card.limit_cents)} · fecha dia{" "}
                      {card.closing_day} · vence dia {card.due_day}
                      <br />
                      Fatura de {monthLabel(monthKey)}:{" "}
                      <strong>{formatBRL(s.invoiceCents)}</strong> · Parcelas
                      futuras: {formatBRL(s.futureInstallmentsCents)} ·
                      Comprometido: {formatBRL(s.committedCents)} (
                      {formatPercent(s.committedRatio)}) · Limite livre
                      estimado: <strong>{formatBRL(s.freeLimitCents)}</strong>
                    </div>
                    <ProgressBar ratio={s.committedRatio ?? 0} />
                  </div>
                  <div className="actions">
                    <Link className="btn btn-ghost btn-sm" href={`/app/cartoes?editarCartao=${card.id}`}>
                      Editar
                    </Link>
                    <form action={deleteCard}>
                      <input type="hidden" name="id" value={card.id} />
                      <button className="btn btn-danger btn-sm" type="submit">Excluir</button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <p className="muted small">
          Limite livre é estimativa pelos seus lançamentos — confira no banco.
          {limits.maxCards === 1
            ? " No plano grátis, você cadastra 1 cartão."
            : ""}
        </p>
        <form action={saveCard} className="card" style={{ marginTop: "1rem" }}>
          <h3 style={{ marginTop: 0 }}>
            {editingCard ? "Editar cartão" : "Novo cartão"}
          </h3>
          {editingCard ? <input type="hidden" name="id" value={editingCard.id} /> : null}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="card-name">Nome do cartão</label>
              <input id="card-name" name="name" required defaultValue={editingCard?.name ?? ""} placeholder="Ex.: Nubank" />
            </div>
            <div className="field">
              <label htmlFor="card-bank">Banco</label>
              <input id="card-bank" name="bank" defaultValue={editingCard?.bank ?? ""} />
            </div>
            <div className="field">
              <label htmlFor="card-limit">Limite total (R$)</label>
              <input id="card-limit" name="limit" inputMode="decimal" required defaultValue={editingCard ? centsToInput(editingCard.limit_cents) : ""} placeholder="8.000,00" />
            </div>
            <div className="field">
              <label htmlFor="card-closing">Dia de fechamento</label>
              <input id="card-closing" name="closing_day" type="number" min={1} max={31} required defaultValue={editingCard?.closing_day ?? 10} />
            </div>
            <div className="field">
              <label htmlFor="card-due">Dia de vencimento</label>
              <input id="card-due" name="due_day" type="number" min={1} max={31} required defaultValue={editingCard?.due_day ?? 17} />
            </div>
          </div>
          <div className="actions">
            <button className="btn btn-accent" type="submit">
              {editingCard ? "Salvar cartão" : "Cadastrar cartão"}
            </button>
            {editingCard ? (
              <Link className="btn btn-ghost" href="/app/cartoes">Cancelar</Link>
            ) : null}
          </div>
        </form>
      </section>

      <section style={{ marginTop: "2.5rem" }}>
        <h2>Compras no cartão (somente 1x)</h2>
        <p className="muted">
          A fatura é automática: comprou depois do fechamento, cai na fatura
          do mês seguinte.
        </p>
        {data.cards.length === 0 ? (
          <p className="alert alert-info">Cadastre um cartão primeiro.</p>
        ) : (
          <form action={saveCardPurchase} className="card" style={{ marginBottom: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>
              {editingPurchase ? "Editar compra 1x" : "Nova compra 1x"}
            </h3>
            {editingPurchase ? <input type="hidden" name="id" value={editingPurchase.id} /> : null}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="purchase-date">Data da compra</label>
                <input id="purchase-date" name="date" type="date" required defaultValue={editingPurchase?.date ?? today} />
              </div>
              <div className="field">
                <label htmlFor="purchase-desc">Descrição</label>
                <input id="purchase-desc" name="description" required defaultValue={editingPurchase?.description ?? ""} />
              </div>
              <div className="field">
                <label htmlFor="purchase-card">Cartão</label>
                <select id="purchase-card" name="card_id" defaultValue={editingPurchase?.card_id ?? data.cards[0]?.id}>
                  {data.cards.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="purchase-amount">Valor (R$)</label>
                <input id="purchase-amount" name="amount" inputMode="decimal" required defaultValue={editingPurchase ? centsToInput(editingPurchase.amount_cents) : ""} />
              </div>
              <div className="field">
                <label htmlFor="purchase-category">Categoria</label>
                <select id="purchase-category" name="category" defaultValue={editingPurchase?.category ?? "Compras"}>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="purchase-note">Observação</label>
                <input id="purchase-note" name="note" defaultValue={editingPurchase?.note ?? ""} />
              </div>
            </div>
            <button className="btn btn-accent" type="submit">
              {editingPurchase ? "Salvar compra" : "Registrar compra 1x"}
            </button>
          </form>
        )}
        {data.cardPurchases.length > 0 ? (
          <div className="list">
            {data.cardPurchases.map((purchase) => (
              <article className="list-item" key={purchase.id}>
                <div>
                  <strong>{purchase.description}</strong>
                  <div className="meta">
                    {data.cards.find((c) => c.id === purchase.card_id)?.name ?? "Cartão"} ·{" "}
                    {purchase.category} · fatura de {monthLabel(purchase.invoice_month)}
                  </div>
                </div>
                <div className="actions">
                  <strong>{formatBRL(purchase.amount_cents)}</strong>
                  <Link className="btn btn-ghost btn-sm" href={`/app/cartoes?editarCompra=${purchase.id}`}>
                    Editar
                  </Link>
                  <form action={deleteCardPurchase}>
                    <input type="hidden" name="id" value={purchase.id} />
                    <button className="btn btn-danger btn-sm" type="submit">Excluir</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      <section style={{ marginTop: "2.5rem" }}>
        <h2>Parcelamentos</h2>
        <p className="muted">
          Cartão ou outra forma (boleto, Pix, financiamento…). O valor da
          parcela é calculado com ajuste de centavos na última. Atualize
          “parcelas pagas” conforme for pagando.
        </p>
        <form action={saveInstallmentPlan} className="card" style={{ marginBottom: "1rem" }}>
          <h3 style={{ marginTop: 0 }}>
            {editingPlan ? "Editar parcelamento" : "Novo parcelamento"}
          </h3>
          {editingPlan ? <input type="hidden" name="id" value={editingPlan.id} /> : null}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="plan-desc">Descrição da compra</label>
              <input id="plan-desc" name="description" required defaultValue={editingPlan?.description ?? ""} placeholder="Ex.: Celular" />
            </div>
            <div className="field">
              <label htmlFor="plan-card">Cartão (se for no cartão)</label>
              <select id="plan-card" name="card_id" defaultValue={editingPlan?.card_id ?? ""}>
                <option value="">Não é cartão</option>
                {data.cards.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="plan-method">Forma de pagamento (se não for cartão)</label>
              <select id="plan-method" name="payment_method" defaultValue={editingPlan && !editingPlan.card_id ? editingPlan.payment_method : "Boleto"}>
                {INSTALLMENT_PAYMENT_METHODS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="plan-category">Categoria</label>
              <select id="plan-category" name="category" defaultValue={editingPlan?.category ?? "Compras"}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="plan-total">Valor total (R$)</label>
              <input id="plan-total" name="total" inputMode="decimal" required defaultValue={editingPlan ? centsToInput(editingPlan.total_cents) : ""} />
            </div>
            <div className="field">
              <label htmlFor="plan-count">Quantidade de parcelas</label>
              <input id="plan-count" name="installments_count" type="number" min={2} max={120} required defaultValue={editingPlan?.installments_count ?? 10} />
            </div>
            <div className="field">
              <label htmlFor="plan-first">Data da 1ª parcela</label>
              <input id="plan-first" name="first_due_date" type="date" required defaultValue={editingPlan?.first_due_date ?? today} />
            </div>
            <div className="field">
              <label htmlFor="plan-paid">Parcelas já pagas</label>
              <input id="plan-paid" name="paid_count" type="number" min={0} max={120} defaultValue={editingPlan?.paid_count ?? 0} />
            </div>
          </div>
          <div className="actions">
            <button className="btn btn-accent" type="submit">
              {editingPlan ? "Salvar parcelamento" : "Registrar parcelamento"}
            </button>
            {editingPlan ? (
              <Link className="btn btn-ghost" href="/app/cartoes">Cancelar</Link>
            ) : null}
          </div>
        </form>

        {data.installmentPlans.length === 0 ? (
          <EmptyState title="Nenhum parcelamento registrado">
            Registre suas compras parceladas para ver a projeção dos próximos
            meses.
          </EmptyState>
        ) : (
          <div className="list">
            {data.installmentPlans.map((plan) => {
              const amounts = installmentAmounts(
                plan.total_cents,
                plan.installments_count,
              );
              const status = installmentStatusForMonth(plan, monthKey);
              const due = nextDueDate(plan);
              return (
                <article className="list-item" key={plan.id}>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <strong>{plan.description}</strong>{" "}
                    <span className="badge">
                      {status === "quitado"
                        ? "Quitado"
                        : status === "parcela-do-mes"
                          ? `Parcela de ${monthLabel(monthKey)}: ${formatBRL(installmentForMonth(plan, monthKey))}`
                          : "Sem parcela neste mês"}
                    </span>
                    <div className="meta">
                      {plan.payment_method} · {plan.category} ·{" "}
                      {plan.installments_count}x de{" "}
                      {formatBRL(amounts[0] ?? 0)} (total{" "}
                      {formatBRL(plan.total_cents)}) · restantes:{" "}
                      {remainingInstallments(plan)} · saldo em aberto:{" "}
                      {formatBRL(remainingBalance(plan))}
                      {due
                        ? ` · próximo vencimento: ${due.split("-").reverse().join("/")}`
                        : ""}
                    </div>
                  </div>
                  <div className="actions">
                    <form action={updatePaidCount} className="actions">
                      <input type="hidden" name="id" value={plan.id} />
                      <input
                        type="hidden"
                        name="installments_count"
                        value={plan.installments_count}
                      />
                      <label className="small" htmlFor={`paid-${plan.id}`}>
                        Pagas
                      </label>
                      <input
                        id={`paid-${plan.id}`}
                        name="paid_count"
                        type="number"
                        min={0}
                        max={plan.installments_count}
                        defaultValue={plan.paid_count}
                        style={{ width: 72 }}
                      />
                      <button className="btn btn-ghost btn-sm" type="submit">
                        Atualizar
                      </button>
                    </form>
                    <Link className="btn btn-ghost btn-sm" href={`/app/cartoes?editarPlano=${plan.id}`}>
                      Editar
                    </Link>
                    <form action={deleteInstallmentPlan}>
                      <input type="hidden" name="id" value={plan.id} />
                      <button className="btn btn-danger btn-sm" type="submit">Excluir</button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
