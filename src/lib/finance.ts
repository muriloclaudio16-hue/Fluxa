import type {
  Card,
  CardPurchase,
  Expense,
  FinanceData,
  Goal,
  Income,
  InstallmentPlan,
} from "./types";
import { EXPENSE_CATEGORIES } from "./types";

/**
 * Cálculos centrais do Fluxa, portados da planilha "Fluxa Comercial Mobile 3.2".
 * Todos os valores monetários são centavos inteiros. Meses são chaves "yyyy-mm".
 * Divergências intencionais em relação à planilha estão documentadas no README.
 */

// ---------- meses ----------

export function monthKeyOf(dateISO: string): string {
  return dateISO.slice(0, 7);
}

export function currentMonthKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function isValidMonthKey(value: string | undefined): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function addMonthsToKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number) as [number, number];
  const total = y * 12 + (m - 1) + delta;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, "0")}`;
}

/** Diferença em meses: b - a. */
export function monthDiff(a: string, b: string): number {
  const [ay, am] = a.split("-").map(Number) as [number, number];
  const [by, bm] = b.split("-").map(Number) as [number, number];
  return (by - ay) * 12 + (bm - am);
}

const MONTH_NAMES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number) as [number, number];
  return `${MONTH_NAMES[m - 1]}/${y}`;
}

export function addMonthsToDate(dateISO: string, delta: number): string {
  const [y, m, d] = dateISO.split("-").map(Number) as [number, number, number];
  const targetKey = addMonthsToKey(`${y}-${String(m).padStart(2, "0")}`, delta);
  const [ty, tm] = targetKey.split("-").map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
  const day = Math.min(d, lastDay);
  return `${targetKey}-${String(day).padStart(2, "0")}`;
}

// ---------- competência (planilha: RECEITAS/DESPESAS) ----------

export function incomeCompetence(income: Income): string {
  return monthKeyOf(income.date);
}

/** Pendente: competência do vencimento. Paga: competência da data do lançamento. */
export function expenseCompetence(expense: Expense): string {
  if (expense.status === "pending" && expense.due_date) {
    return monthKeyOf(expense.due_date);
  }
  return monthKeyOf(expense.date);
}

// ---------- fatura de compra 1x (planilha: COMPRAS NO CARTÃO) ----------

/** Se o dia da compra passa do fechamento, cai na fatura do mês seguinte. */
export function invoiceMonthForPurchase(
  purchaseDateISO: string,
  closingDay: number,
): string {
  const day = Number(purchaseDateISO.slice(8, 10));
  const base = monthKeyOf(purchaseDateISO);
  return day > closingDay ? addMonthsToKey(base, 1) : base;
}

// ---------- parcelamentos (planilha: PARCELAMENTOS) ----------

/**
 * Valor de cada parcela: ROUND(total/qtd) nas primeiras, ajuste de centavos
 * na última, para a soma fechar exatamente o total.
 */
export function installmentAmounts(
  totalCents: number,
  count: number,
): number[] {
  if (count < 1) return [];
  if (count === 1) return [totalCents];
  const base = Math.round(totalCents / count);
  const amounts = Array.from({ length: count - 1 }, () => base);
  amounts.push(totalCents - base * (count - 1));
  return amounts;
}

export function installmentIndexForMonth(
  plan: InstallmentPlan,
  monthKey: string,
): number {
  return monthDiff(monthKeyOf(plan.first_due_date), monthKey) + 1;
}

/**
 * Parcela devida no mês selecionado. Parcelas já marcadas como pagas não
 * entram de novo (mesma regra da projeção da planilha).
 */
export function installmentForMonth(
  plan: InstallmentPlan,
  monthKey: string,
): number {
  const index = installmentIndexForMonth(plan, monthKey);
  if (index <= plan.paid_count || index > plan.installments_count) return 0;
  const amounts = installmentAmounts(plan.total_cents, plan.installments_count);
  return amounts[index - 1] ?? 0;
}

export function remainingInstallments(plan: InstallmentPlan): number {
  return Math.max(0, plan.installments_count - plan.paid_count);
}

/** Saldo parcelado em aberto: soma exata das parcelas restantes. */
export function remainingBalance(plan: InstallmentPlan): number {
  const amounts = installmentAmounts(plan.total_cents, plan.installments_count);
  return amounts
    .slice(plan.paid_count)
    .reduce((sum, value) => sum + value, 0);
}

/** Soma das parcelas já pagas (para acumulado por categoria). */
export function paidInstallmentsTotal(plan: InstallmentPlan): number {
  const amounts = installmentAmounts(plan.total_cents, plan.installments_count);
  return amounts
    .slice(0, plan.paid_count)
    .reduce((sum, value) => sum + value, 0);
}

export function nextDueDate(plan: InstallmentPlan): string | null {
  if (remainingInstallments(plan) === 0) return null;
  return addMonthsToDate(plan.first_due_date, plan.paid_count);
}

export type InstallmentMonthStatus =
  | "quitado"
  | "parcela-do-mes"
  | "sem-parcela";

export function installmentStatusForMonth(
  plan: InstallmentPlan,
  monthKey: string,
): InstallmentMonthStatus {
  if (remainingInstallments(plan) === 0) return "quitado";
  return installmentForMonth(plan, monthKey) > 0
    ? "parcela-do-mes"
    : "sem-parcela";
}

// ---------- cartões (planilha: CARTÕES) ----------

export interface CardSummary {
  card: Card;
  /** Fatura do mês: compras 1x da competência + parcela do mês no cartão. */
  invoiceCents: number;
  /** Parcelas futuras: saldo em aberto menos a parcela do mês. */
  futureInstallmentsCents: number;
  committedCents: number;
  /** Estimativa: limite − comprometimento, nunca negativo. */
  freeLimitCents: number;
  committedRatio: number | null;
}

export function cardSummary(
  card: Card,
  purchases: CardPurchase[],
  plans: InstallmentPlan[],
  monthKey: string,
): CardSummary {
  const purchasesTotal = purchases
    .filter((p) => p.card_id === card.id && p.invoice_month === monthKey)
    .reduce((sum, p) => sum + p.amount_cents, 0);
  const cardPlans = plans.filter((p) => p.card_id === card.id);
  const installmentThisMonth = cardPlans.reduce(
    (sum, p) => sum + installmentForMonth(p, monthKey),
    0,
  );
  const openBalance = cardPlans.reduce(
    (sum, p) => sum + remainingBalance(p),
    0,
  );
  const invoiceCents = purchasesTotal + installmentThisMonth;
  const futureInstallmentsCents = Math.max(
    0,
    openBalance - installmentThisMonth,
  );
  const committedCents = invoiceCents + futureInstallmentsCents;
  return {
    card,
    invoiceCents,
    futureInstallmentsCents,
    committedCents,
    freeLimitCents: Math.max(0, card.limit_cents - committedCents),
    committedRatio:
      card.limit_cents > 0 ? committedCents / card.limit_cents : null,
  };
}

// ---------- dashboard (planilha: INÍCIO_DASHBOARD) ----------

export interface DashboardSummary {
  monthKey: string;
  incomeReceivedCents: number;
  incomePendingCents: number;
  directExpensesCents: number;
  cardInvoicesCents: number;
  nonCardInstallmentsCents: number;
  /** Despesas diretas + faturas + parcelas fora de cartão. Sem dupla contagem. */
  commitmentsCents: number;
  projectedBalanceCents: number;
  pendingBillsCents: number;
  incomeCommittedRatio: number | null;
  savedThisMonthCents: number;
  cashAccumulatedCents: number;
  cardSummaries: CardSummary[];
}

export function dashboardSummary(
  data: FinanceData,
  monthKey: string,
): DashboardSummary {
  const incomeReceivedCents = data.incomes
    .filter(
      (i) => i.status === "received" && incomeCompetence(i) === monthKey,
    )
    .reduce((s, i) => s + i.amount_cents, 0);
  const incomePendingCents = data.incomes
    .filter((i) => i.status === "pending" && incomeCompetence(i) === monthKey)
    .reduce((s, i) => s + i.amount_cents, 0);
  const directExpensesCents = data.expenses
    .filter((e) => expenseCompetence(e) === monthKey)
    .reduce((s, e) => s + e.amount_cents, 0);
  const pendingBillsCents = data.expenses
    .filter(
      (e) => e.status === "pending" && expenseCompetence(e) === monthKey,
    )
    .reduce((s, e) => s + e.amount_cents, 0);

  const cardSummaries = data.cards.map((card) =>
    cardSummary(card, data.cardPurchases, data.installmentPlans, monthKey),
  );
  const cardInvoicesCents = cardSummaries.reduce(
    (s, c) => s + c.invoiceCents,
    0,
  );
  const nonCardInstallmentsCents = data.installmentPlans
    .filter((p) => !p.card_id)
    .reduce((s, p) => s + installmentForMonth(p, monthKey), 0);

  const commitmentsCents =
    directExpensesCents + cardInvoicesCents + nonCardInstallmentsCents;

  // Caixa acumulado até o fim do mês selecionado. A planilha subtraía só
  // despesas diretas pagas; aqui também saem compras de cartão já faturadas
  // e parcelas já pagas, para não superestimar o caixa (ver README).
  const receivedUntil = data.incomes
    .filter(
      (i) => i.status === "received" && incomeCompetence(i) <= monthKey,
    )
    .reduce((s, i) => s + i.amount_cents, 0);
  const paidDirectUntil = data.expenses
    .filter((e) => e.status === "paid" && monthKeyOf(e.date) <= monthKey)
    .reduce((s, e) => s + e.amount_cents, 0);
  const cardPurchasesUntil = data.cardPurchases
    .filter((p) => p.invoice_month <= monthKey)
    .reduce((s, p) => s + p.amount_cents, 0);
  const paidInstallmentsUntil = data.installmentPlans.reduce((sum, plan) => {
    const amounts = installmentAmounts(
      plan.total_cents,
      plan.installments_count,
    );
    let planSum = 0;
    for (let idx = 1; idx <= plan.paid_count; idx++) {
      const dueMonth = addMonthsToKey(
        monthKeyOf(plan.first_due_date),
        idx - 1,
      );
      if (dueMonth <= monthKey) planSum += amounts[idx - 1] ?? 0;
    }
    return sum + planSum;
  }, 0);
  const cashAccumulatedCents =
    receivedUntil -
    paidDirectUntil -
    cardPurchasesUntil -
    paidInstallmentsUntil;

  return {
    monthKey,
    incomeReceivedCents,
    incomePendingCents,
    directExpensesCents,
    cardInvoicesCents,
    nonCardInstallmentsCents,
    commitmentsCents,
    projectedBalanceCents: incomeReceivedCents - commitmentsCents,
    pendingBillsCents,
    incomeCommittedRatio:
      incomeReceivedCents > 0
        ? commitmentsCents / incomeReceivedCents
        : null,
    savedThisMonthCents: data.goals.reduce(
      (s, g) => s + g.saved_this_month_cents,
      0,
    ),
    cashAccumulatedCents,
    cardSummaries,
  };
}

// ---------- previsão mês a mês ----------

export interface ForecastMonth {
  monthKey: string;
  knownIncomeCents: number;
  directExpensesCents: number;
  cardInvoicesCents: number;
  nonCardInstallmentsCents: number;
  commitmentsCents: number;
  incomeCommittedRatio: number | null;
  projectedBalanceCents: number;
}

export function forecast(
  data: FinanceData,
  startMonthKey: string,
  months: number,
): ForecastMonth[] {
  return Array.from({ length: months }, (_, i) => {
    const monthKey = addMonthsToKey(startMonthKey, i);
    const summary = dashboardSummary(data, monthKey);
    // Na previsão, a renda conhecida inclui pendentes já lançadas.
    const knownIncomeCents =
      summary.incomeReceivedCents + summary.incomePendingCents;
    return {
      monthKey,
      knownIncomeCents,
      directExpensesCents: summary.directExpensesCents,
      cardInvoicesCents: summary.cardInvoicesCents,
      nonCardInstallmentsCents: summary.nonCardInstallmentsCents,
      commitmentsCents: summary.commitmentsCents,
      incomeCommittedRatio:
        knownIncomeCents > 0
          ? summary.commitmentsCents / knownIncomeCents
          : null,
      projectedBalanceCents: knownIncomeCents - summary.commitmentsCents,
    };
  });
}

// ---------- metas (planilha: METAS) ----------

export function goalProgress(goal: Goal): number {
  if (goal.target_cents <= 0) return 0;
  return Math.min(1, goal.saved_cents / goal.target_cents);
}

export function goalRemaining(goal: Goal): number {
  return Math.max(0, goal.target_cents - goal.saved_cents);
}

// ---------- relatórios (planilha: RELATÓRIOS) ----------

export interface MonthlyReportRow {
  monthKey: string;
  incomeReceivedCents: number;
  directExpensesCents: number;
  creditAndInstallmentsCents: number;
  totalExpensesCents: number;
  resultCents: number;
  accumulatedCents: number;
  incomeCommittedRatio: number | null;
}

export function monthlyReport(
  data: FinanceData,
  year: number,
): MonthlyReportRow[] {
  let accumulated = 0;
  return Array.from({ length: 12 }, (_, i) => {
    const monthKey = `${year}-${String(i + 1).padStart(2, "0")}`;
    const summary = dashboardSummary(data, monthKey);
    const creditAndInstallmentsCents =
      summary.cardInvoicesCents + summary.nonCardInstallmentsCents;
    const totalExpensesCents =
      summary.directExpensesCents + creditAndInstallmentsCents;
    const resultCents = summary.incomeReceivedCents - totalExpensesCents;
    accumulated += resultCents;
    return {
      monthKey,
      incomeReceivedCents: summary.incomeReceivedCents,
      directExpensesCents: summary.directExpensesCents,
      creditAndInstallmentsCents,
      totalExpensesCents,
      resultCents,
      accumulatedCents: accumulated,
      incomeCommittedRatio:
        summary.incomeReceivedCents > 0
          ? totalExpensesCents / summary.incomeReceivedCents
          : null,
    };
  });
}

export interface CategoryRankingRow {
  category: string;
  monthCents: number;
  monthShare: number | null;
  /**
   * Acumulado até o mês selecionado. A planilha somava o valor TOTAL dos
   * parcelamentos; aqui entram só as parcelas já pagas (ver README).
   */
  accumulatedCents: number;
}

export function categoryRanking(
  data: FinanceData,
  monthKey: string,
): CategoryRankingRow[] {
  const rows = EXPENSE_CATEGORIES.map((category) => {
    const directMonth = data.expenses
      .filter(
        (e) =>
          e.category === category && expenseCompetence(e) === monthKey,
      )
      .reduce((s, e) => s + e.amount_cents, 0);
    const purchasesMonth = data.cardPurchases
      .filter(
        (p) => p.category === category && p.invoice_month === monthKey,
      )
      .reduce((s, p) => s + p.amount_cents, 0);
    const installmentsMonth = data.installmentPlans
      .filter((p) => p.category === category)
      .reduce((s, p) => s + installmentForMonth(p, monthKey), 0);

    const directAccumulated = data.expenses
      .filter(
        (e) =>
          e.category === category && expenseCompetence(e) <= monthKey,
      )
      .reduce((s, e) => s + e.amount_cents, 0);
    const purchasesAccumulated = data.cardPurchases
      .filter(
        (p) => p.category === category && p.invoice_month <= monthKey,
      )
      .reduce((s, p) => s + p.amount_cents, 0);
    const installmentsAccumulated = data.installmentPlans
      .filter((p) => p.category === category)
      .reduce((s, p) => s + paidInstallmentsTotal(p), 0);

    return {
      category,
      monthCents: directMonth + purchasesMonth + installmentsMonth,
      monthShare: null as number | null,
      accumulatedCents:
        directAccumulated + purchasesAccumulated + installmentsAccumulated,
    };
  });
  const totalMonth = rows.reduce((s, r) => s + r.monthCents, 0);
  for (const row of rows) {
    row.monthShare = totalMonth > 0 ? row.monthCents / totalMonth : null;
  }
  return rows.sort((a, b) => b.monthCents - a.monthCents);
}
