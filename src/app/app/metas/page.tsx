import Link from "next/link";
import { EmptyState, ProgressBar } from "@/components/app-ui";
import { Feedback } from "@/components/chrome";
import { getSessionData } from "@/lib/data";
import { goalProgress, goalRemaining } from "@/lib/finance";
import { centsToInput, formatBRL, formatPercent } from "@/lib/format";
import { PLAN_LIMITS, effectivePlan } from "@/lib/plans";
import { contributeGoal, deleteGoal, saveGoal } from "../actions";

export default async function MetasPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; ok?: string; editar?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionData();
  const limits = PLAN_LIMITS[effectivePlan(session.profile)];
  const editing = session.data.goals.find((g) => g.id === params.editar);
  const totals = {
    target: session.data.goals.reduce((s, g) => s + g.target_cents, 0),
    saved: session.data.goals.reduce((s, g) => s + g.saved_cents, 0),
    month: session.data.goals.reduce(
      (s, g) => s + g.saved_this_month_cents,
      0,
    ),
  };

  return (
    <>
      <h1>Metas</h1>
      <p className="muted">
        Quanto você quer guardar, quanto já guardou e quanto guardou neste
        mês.
        {limits.maxGoals === 2 ? " No plano grátis, até 2 metas." : ""}
      </p>
      <Feedback searchParams={params} />
      <form action={saveGoal} className="card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginTop: 0 }}>{editing ? "Editar meta" : "Nova meta"}</h2>
        {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="goal-name">Nome da meta</label>
            <input id="goal-name" name="name" required defaultValue={editing?.name ?? ""} placeholder="Ex.: Reserva de emergência" />
          </div>
          <div className="field">
            <label htmlFor="goal-target">Valor desejado (R$)</label>
            <input id="goal-target" name="target" inputMode="decimal" required defaultValue={editing ? centsToInput(editing.target_cents) : ""} />
          </div>
          <div className="field">
            <label htmlFor="goal-saved">Já guardado (R$)</label>
            <input id="goal-saved" name="saved" inputMode="decimal" defaultValue={editing ? centsToInput(editing.saved_cents) : "0,00"} />
          </div>
          <div className="field">
            <label htmlFor="goal-month">Guardado no mês (R$)</label>
            <input id="goal-month" name="saved_this_month" inputMode="decimal" defaultValue={editing ? centsToInput(editing.saved_this_month_cents) : "0,00"} />
          </div>
          <div className="field">
            <label htmlFor="goal-deadline">Prazo</label>
            <input id="goal-deadline" name="deadline" type="date" defaultValue={editing?.deadline ?? ""} />
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-accent" type="submit">
            {editing ? "Salvar meta" : "Criar meta"}
          </button>
          {editing ? (
            <Link className="btn btn-ghost" href="/app/metas">Cancelar</Link>
          ) : null}
        </div>
      </form>

      {session.data.goals.length === 0 ? (
        <EmptyState title="Nenhuma meta ainda">
          Crie sua primeira meta e acompanhe o progresso aqui e no início.
        </EmptyState>
      ) : (
        <>
          <p>
            <strong>Totais:</strong> objetivo {formatBRL(totals.target)} ·
            guardado {formatBRL(totals.saved)} · neste mês{" "}
            {formatBRL(totals.month)} ·{" "}
            {formatPercent(totals.target ? totals.saved / totals.target : null)}{" "}
            concluído
          </p>
          <div className="list">
            {session.data.goals.map((goal) => (
              <article className="list-item" key={goal.id}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <strong>{goal.name}</strong>
                  <div className="meta">
                    {formatBRL(goal.saved_cents)} de{" "}
                    {formatBRL(goal.target_cents)} · faltam{" "}
                    {formatBRL(goalRemaining(goal))} ·{" "}
                    {formatPercent(goalProgress(goal))} concluído
                    {goal.deadline
                      ? ` · prazo ${goal.deadline.split("-").reverse().join("/")}`
                      : ""}
                  </div>
                  <ProgressBar ratio={goalProgress(goal)} />
                </div>
                <div className="actions">
                  <form action={contributeGoal} className="actions">
                    <input type="hidden" name="id" value={goal.id} />
                    <label className="small" htmlFor={`contrib-${goal.id}`}>
                      Guardar R$
                    </label>
                    <input
                      id={`contrib-${goal.id}`}
                      name="amount"
                      inputMode="decimal"
                      required
                      placeholder="100,00"
                      style={{ width: 100 }}
                    />
                    <button className="btn btn-accent btn-sm" type="submit">
                      Guardar
                    </button>
                  </form>
                  <Link className="btn btn-ghost btn-sm" href={`/app/metas?editar=${goal.id}`}>
                    Editar
                  </Link>
                  <form action={deleteGoal}>
                    <input type="hidden" name="id" value={goal.id} />
                    <button className="btn btn-danger btn-sm" type="submit">Excluir</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
