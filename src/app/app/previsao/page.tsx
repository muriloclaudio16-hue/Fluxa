import Link from "next/link";
import { MonthSelector, ProgressBar } from "@/components/app-ui";
import { getSessionData } from "@/lib/data";
import {
  currentMonthKey,
  forecast,
  isValidMonthKey,
  monthLabel,
} from "@/lib/finance";
import { formatBRL, formatPercent } from "@/lib/format";
import { PLAN_LIMITS, effectivePlan } from "@/lib/plans";

export default async function PrevisaoPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const params = await searchParams;
  const startMonth = isValidMonthKey(params.mes)
    ? params.mes
    : currentMonthKey();
  const session = await getSessionData();
  const plan = effectivePlan(session.profile);
  const months = PLAN_LIMITS[plan].forecastMonths;
  const rows = forecast(session.data, startMonth, months);
  const maxCommitments = Math.max(1, ...rows.map((r) => r.commitmentsCents));

  return (
    <>
      <div className="app-topbar">
        <div>
          <h1 style={{ margin: 0 }}>Previsão de comprometimento</h1>
          <p className="muted" style={{ margin: 0 }}>
            Quanto dos próximos {months} meses já tem destino: contas,
            faturas e parcelas.
            {plan === "free"
              ? " No Premium, a previsão vai a 12 meses."
              : ""}
          </p>
        </div>
        <MonthSelector monthKey={startMonth} action="/app/previsao" />
      </div>

      <section className="card forecast-bars" aria-label="Previsão mês a mês">
        {rows.map((row) => (
          <div className="forecast-row" key={row.monthKey}>
            <div className="head">
              <strong>{monthLabel(row.monthKey)}</strong>
              <span>
                Compromissos {formatBRL(row.commitmentsCents)}
                {row.knownIncomeCents > 0
                  ? ` · ${formatPercent(row.incomeCommittedRatio)} da renda conhecida`
                  : " · sem receita lançada neste mês"}
              </span>
            </div>
            <ProgressBar ratio={row.commitmentsCents / maxCommitments} />
            <p className="muted small" style={{ margin: 0 }}>
              Contas {formatBRL(row.directExpensesCents)} · Faturas{" "}
              {formatBRL(row.cardInvoicesCents)} · Parcelas fora de cartão{" "}
              {formatBRL(row.nonCardInstallmentsCents)} · Renda conhecida{" "}
              {formatBRL(row.knownIncomeCents)} · Saldo projetado{" "}
              {formatBRL(row.projectedBalanceCents)}
            </p>
          </div>
        ))}
      </section>

      {plan === "free" ? (
        <p className="alert alert-info" style={{ marginTop: "1.5rem" }}>
          Você está vendo 3 meses. Com o Premium, a previsão cobre 12 meses
          — o ano inteiro de parcelas na sua frente.{" "}
          <Link href="/app/upgrade">Conhecer o Premium</Link>
        </p>
      ) : null}
      <p className="muted small">
        A previsão usa os lançamentos existentes. Receitas futuras só entram
        se você lançá-las como pendentes nos meses seguintes.
      </p>
    </>
  );
}
