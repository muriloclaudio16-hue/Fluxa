import Link from "next/link";
import { EmptyState } from "@/components/app-ui";
import { Feedback } from "@/components/chrome";
import { getSessionData } from "@/lib/data";
import { expenseCompetence, monthLabel } from "@/lib/finance";
import { centsToInput, formatBRL } from "@/lib/format";
import { EXPENSE_CATEGORIES, EXPENSE_PAYMENT_METHODS } from "@/lib/types";
import { deleteExpense, saveExpense } from "../actions";

export default async function DespesasPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; ok?: string; editar?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionData();
  const editing = session.data.expenses.find((e) => e.id === params.editar);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <h1>Despesas</h1>
      <p className="muted">
        Contas pagas fora do cartão (Pix, débito, boleto…). Compra no cartão
        vai em <Link href="/app/cartoes">Cartões e parcelas</Link> — cada
        gasto uma única vez. Pendente conta no mês do vencimento; paga, no
        mês do lançamento.
      </p>
      <Feedback searchParams={params} />
      <form action={saveExpense} className="card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginTop: 0 }}>
          {editing ? "Editar despesa" : "Nova despesa"}
        </h2>
        {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="date">Data do lançamento</label>
            <input id="date" name="date" type="date" required defaultValue={editing?.date ?? today} />
          </div>
          <div className="field">
            <label htmlFor="due_date">Vencimento</label>
            <input id="due_date" name="due_date" type="date" defaultValue={editing?.due_date ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="description">Descrição</label>
            <input id="description" name="description" required defaultValue={editing?.description ?? ""} placeholder="Ex.: Aluguel" />
          </div>
          <div className="field">
            <label htmlFor="category">Categoria</label>
            <select id="category" name="category" defaultValue={editing?.category ?? "Moradia"}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="kind">Tipo</label>
            <select id="kind" name="kind" defaultValue={editing?.kind ?? "variable"}>
              <option value="fixed">Fixa</option>
              <option value="variable">Variável</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="payment_method">Forma de pagamento</label>
            <select id="payment_method" name="payment_method" defaultValue={editing?.payment_method ?? "Pix"}>
              {EXPENSE_PAYMENT_METHODS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="amount">Valor (R$)</label>
            <input id="amount" name="amount" inputMode="decimal" required defaultValue={editing ? centsToInput(editing.amount_cents) : ""} placeholder="1.600,00" />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={editing?.status ?? "pending"}>
              <option value="pending">Pendente</option>
              <option value="paid">Pago</option>
            </select>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-accent" type="submit">
            {editing ? "Salvar alterações" : "Lançar despesa"}
          </button>
          {editing ? (
            <Link className="btn btn-ghost" href="/app/despesas">Cancelar edição</Link>
          ) : null}
        </div>
      </form>

      {session.data.expenses.length === 0 ? (
        <EmptyState title="Nenhuma despesa lançada">
          Lance aluguel, contas e gastos do dia a dia para enxergar os
          compromissos do mês.
        </EmptyState>
      ) : (
        <div className="list">
          {session.data.expenses.map((expense) => (
            <article className="list-item" key={expense.id}>
              <div>
                <strong>{expense.description}</strong>{" "}
                <span className={`badge ${expense.status === "pending" ? "badge-warn" : ""}`}>
                  {expense.status === "paid" ? "Pago" : "Pendente"}
                </span>
                <div className="meta">
                  {expense.category} · {expense.kind === "fixed" ? "Fixa" : "Variável"} ·{" "}
                  {expense.payment_method} · competência{" "}
                  {monthLabel(expenseCompetence(expense))}
                </div>
              </div>
              <div className="actions">
                <strong>{formatBRL(expense.amount_cents)}</strong>
                <Link className="btn btn-ghost btn-sm" href={`/app/despesas?editar=${expense.id}`}>
                  Editar
                </Link>
                <form action={deleteExpense}>
                  <input type="hidden" name="id" value={expense.id} />
                  <button className="btn btn-danger btn-sm" type="submit">Excluir</button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
