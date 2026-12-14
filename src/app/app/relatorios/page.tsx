import Link from "next/link";
import { MonthSelector } from "@/components/app-ui";
import { getSessionData } from "@/lib/data";
import {
  categoryRanking,
  currentMonthKey,
  isValidMonthKey,
  monthLabel,
  monthlyReport,
} from "@/lib/finance";
import { formatBRL, formatPercent } from "@/lib/format";
import { effectivePlan } from "@/lib/plans";

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; ano?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionData();
  const plan = effectivePlan(session.profile);
  const monthKey = isValidMonthKey(params.mes) ? params.mes : currentMonthKey();
  const yearParam = Number(params.ano);
  const year =
    Number.isInteger(yearParam) && yearParam >= 2000 && yearParam <= 2100
      ? yearParam
      : Number(monthKey.slice(0, 4));

  if (plan === "free") {
    return (
      <>
        <h1>Relatórios</h1>
        <div className="card">
          <span className="badge">Premium</span>
          <h2>Demonstrativo do ano e ranking de categorias</h2>
          <p>
            Veja mês a mês receitas, despesas diretas, compras no crédito +
            parcelas, resultado e acumulado do ano — e descubra em quais
            categorias o dinheiro está indo.
          </p>
          <Link className="btn btn-accent" href="/app/upgrade">
            Virar Premium
          </Link>
        </div>
      </>
    );
  }

  const rows = monthlyReport(session.data, year);
  const ranking = categoryRanking(session.data, monthKey);
  const totals = rows.reduce(
    (acc, r) => ({
      income: acc.income + r.incomeReceivedCents,
      direct: acc.direct + r.directExpensesCents,
      credit: acc.credit + r.creditAndInstallmentsCents,
      total: acc.total + r.totalExpensesCents,
      result: acc.result + r.resultCents,
    }),
    { income: 0, direct: 0, credit: 0, total: 0, result: 0 },
  );

  return (
    <>
      <div className="app-topbar">
        <div>
          <h1 style={{ margin: 0 }}>Relatórios {year}</h1>
          <p className="muted" style={{ margin: 0 }}>
            Demonstrativo mensal e ranking de categorias de{" "}
            {monthLabel(monthKey)}.
          </p>
        </div>
        <div className="actions">
          <form action="/app/relatorios" method="get" className="actions">
            <label htmlFor="ano" style={{ margin: 0 }}>Ano</label>
            <input id="ano" name="ano" type="number" min={2000} max={2100} defaultValue={year} style={{ width: 100 }} />
            <input type="hidden" name="mes" value={monthKey} />
            <button className="btn btn-ghost btn-sm" type="submit">Ver ano</button>
          </form>
          <MonthSelector monthKey={monthKey} action="/app/relatorios" />
        </div>
      </div>

      <section className="card table-wrap" aria-label="Demonstrativo mensal">
        <table>
          <thead>
            <tr>
              <th>Mês</th>
              <th className="num">Receitas</th>
              <th className="num">Despesas diretas</th>
              <th className="num">Crédito + parcelas</th>
              <th className="num">Despesas totais</th>
              <th className="num">Resultado</th>
              <th className="num">Acumulado</th>
              <th className="num">% comprometido</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.monthKey}>
                <td>{monthLabel(row.monthKey)}</td>
                <td className="num">{formatBRL(row.incomeReceivedCents)}</td>
                <td className="num">{formatBRL(row.directExpensesCents)}</td>
                <td className="num">{formatBRL(row.creditAndInstallmentsCents)}</td>
                <td className="num">{formatBRL(row.totalExpensesCents)}</td>
                <td className="num">{formatBRL(row.resultCents)}</td>
                <td className="num">{formatBRL(row.accumulatedCents)}</td>
                <td className="num">{formatPercent(row.incomeCommittedRatio)}</td>
              </tr>
            ))}
            <tr>
              <td><strong>Total do ano</strong></td>
              <td className="num"><strong>{formatBRL(totals.income)}</strong></td>
              <td className="num"><strong>{formatBRL(totals.direct)}</strong></td>
              <td className="num"><strong>{formatBRL(totals.credit)}</strong></td>
              <td className="num"><strong>{formatBRL(totals.total)}</strong></td>
              <td className="num"><strong>{formatBRL(totals.result)}</strong></td>
              <td className="num">—</td>
              <td className="num">—</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="card table-wrap" style={{ marginTop: "1.5rem" }} aria-label="Ranking de categorias">
        <h2 style={{ marginTop: 0 }}>
          Ranking de categorias — {monthLabel(monthKey)}
        </h2>
        <table>
          <thead>
            <tr>
              <th>Categoria</th>
              <th className="num">Gasto no mês</th>
              <th className="num">% do mês</th>
              <th className="num">Acumulado até o mês</th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((row) => (
              <tr key={row.category}>
                <td>{row.category}</td>
                <td className="num">{formatBRL(row.monthCents)}</td>
                <td className="num">{formatPercent(row.monthShare)}</td>
                <td className="num">{formatBRL(row.accumulatedCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">
          No acumulado, parcelamentos entram só pelas parcelas já pagas —
          nunca pelo valor total da compra.
        </p>
      </section>
    </>
  );
}
