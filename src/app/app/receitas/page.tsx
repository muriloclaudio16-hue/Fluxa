import Link from "next/link";
import { EmptyState } from "@/components/app-ui";
import { Feedback } from "@/components/chrome";
import { getSessionData } from "@/lib/data";
import { incomeCompetence, monthLabel } from "@/lib/finance";
import { centsToInput, formatBRL } from "@/lib/format";
import { INCOME_CATEGORIES } from "@/lib/types";
import { deleteIncome, saveIncome } from "../actions";

export default async function ReceitasPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; ok?: string; editar?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionData();
  const editing = session.data.incomes.find((i) => i.id === params.editar);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <h1>Receitas</h1>
      <p className="muted">
        Só receitas <strong>recebidas</strong> entram no dashboard e nos
        relatórios. Pendentes ficam listadas para você não esquecer.
      </p>
      <Feedback searchParams={params} />
      <form action={saveIncome} className="card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginTop: 0 }}>
          {editing ? "Editar receita" : "Nova receita"}
        </h2>
        {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="date">Data</label>
            <input id="date" name="date" type="date" required defaultValue={editing?.date ?? today} />
          </div>
          <div className="field">
            <label htmlFor="description">Descrição</label>
            <input id="description" name="description" required defaultValue={editing?.description ?? ""} placeholder="Ex.: Salário de janeiro" />
          </div>
          <div className="field">
            <label htmlFor="category">Categoria</label>
            <select id="category" name="category" defaultValue={editing?.category ?? "Salário"}>
              {INCOME_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="source">Origem da renda</label>
            <input id="source" name="source" defaultValue={editing?.source ?? ""} placeholder="Ex.: Empresa, cliente…" />
          </div>
          <div className="field">
            <label htmlFor="amount">Valor (R$)</label>
            <input id="amount" name="amount" inputMode="decimal" required defaultValue={editing ? centsToInput(editing.amount_cents) : ""} placeholder="5.200,00" />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={editing?.status ?? "received"}>
              <option value="received">Recebido</option>
              <option value="pending">Pendente</option>
            </select>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-accent" type="submit">
            {editing ? "Salvar alterações" : "Lançar receita"}
          </button>
          {editing ? (
            <Link className="btn btn-ghost" href="/app/receitas">Cancelar edição</Link>
          ) : null}
        </div>
      </form>

      {session.data.incomes.length === 0 ? (
        <EmptyState title="Nenhuma receita lançada">
          Lance seu salário ou outra renda para o dashboard calcular o
          comprometimento.
        </EmptyState>
      ) : (
        <div className="list">
          {session.data.incomes.map((income) => (
            <article className="list-item" key={income.id}>
              <div>
                <strong>{income.description}</strong>{" "}
                <span className={`badge ${income.status === "pending" ? "badge-warn" : ""}`}>
                  {income.status === "received" ? "Recebido" : "Pendente"}
                </span>
                <div className="meta">
                  {income.category}
                  {income.source ? ` · ${income.source}` : ""} · competência{" "}
                  {monthLabel(incomeCompetence(income))}
                </div>
              </div>
              <div className="actions">
                <strong>{formatBRL(income.amount_cents)}</strong>
                <Link className="btn btn-ghost btn-sm" href={`/app/receitas?editar=${income.id}`}>
                  Editar
                </Link>
                <form action={deleteIncome}>
                  <input type="hidden" name="id" value={income.id} />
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
