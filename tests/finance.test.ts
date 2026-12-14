import { describe, expect, it } from "vitest";
import {
  cardSummary,
  categoryRanking,
  dashboardSummary,
  expenseCompetence,
  forecast,
  goalProgress,
  installmentAmounts,
  installmentForMonth,
  invoiceMonthForPurchase,
  monthlyReport,
  nextDueDate,
  remainingBalance,
} from "@/lib/finance";
import type { FinanceData, InstallmentPlan } from "@/lib/types";

const plan = (over: Partial<InstallmentPlan> = {}): InstallmentPlan => ({
  id: "p1",
  description: "TV",
  card_id: "c1",
  payment_method: "Cartão",
  category: "Compras",
  total_cents: 10000,
  installments_count: 3,
  first_due_date: "2026-01-10",
  paid_count: 0,
  ...over,
});

const empty: FinanceData = {
  incomes: [],
  expenses: [],
  cards: [],
  cardPurchases: [],
  installmentPlans: [],
  goals: [],
};

describe("parcelas: arredondamento com ajuste na última", () => {
  it("fecha o total exato", () => {
    expect(installmentAmounts(10000, 3)).toEqual([3333, 3333, 3334]);
    expect(installmentAmounts(9999, 3)).toEqual([3333, 3333, 3333]);
    expect(installmentAmounts(100, 1)).toEqual([100]);
    const amounts = installmentAmounts(123456, 12);
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(123456);
  });

  it("parcela do mês respeita pagas e restantes", () => {
    const p = plan({ paid_count: 1 });
    expect(installmentForMonth(p, "2026-01")).toBe(0); // já paga
    expect(installmentForMonth(p, "2026-02")).toBe(3333);
    expect(installmentForMonth(p, "2026-03")).toBe(3334); // última ajustada
    expect(installmentForMonth(p, "2026-04")).toBe(0);
    expect(remainingBalance(p)).toBe(6667);
    expect(nextDueDate(p)).toBe("2026-02-10");
  });

  it("quitado não deixa resíduo de centavos", () => {
    const p = plan({ total_cents: 10000, installments_count: 3, paid_count: 3 });
    expect(remainingBalance(p)).toBe(0);
    expect(nextDueDate(p)).toBeNull();
  });
});

describe("fatura de compra 1x pelo dia de fechamento", () => {
  it("antes/no fechamento cai no mês; depois, no seguinte", () => {
    expect(invoiceMonthForPurchase("2026-01-05", 10)).toBe("2026-01");
    expect(invoiceMonthForPurchase("2026-01-10", 10)).toBe("2026-01");
    expect(invoiceMonthForPurchase("2026-01-11", 10)).toBe("2026-02");
    expect(invoiceMonthForPurchase("2026-12-20", 10)).toBe("2027-01");
  });
});

describe("competência de despesa", () => {
  const base = {
    id: "e1",
    date: "2026-01-05",
    description: "Aluguel",
    category: "Moradia",
    kind: "fixed" as const,
    payment_method: "Pix",
    amount_cents: 150000,
    due_date: "2026-02-01",
  };
  it("pendente usa vencimento; paga usa lançamento", () => {
    expect(expenseCompetence({ ...base, status: "pending" })).toBe("2026-02");
    expect(expenseCompetence({ ...base, status: "paid" })).toBe("2026-01");
  });
});

describe("cartão: fatura, futuras e limite livre estimado", () => {
  it("soma compras 1x + parcela do mês, sem dupla contagem", () => {
    const card = {
      id: "c1",
      name: "Nubank",
      bank: "Nu",
      limit_cents: 500000,
      closing_day: 10,
      due_day: 17,
    };
    const summary = cardSummary(
      card,
      [
        {
          id: "b1",
          date: "2026-01-05",
          description: "Mercado",
          card_id: "c1",
          amount_cents: 20000,
          category: "Alimentação",
          note: null,
          invoice_month: "2026-01",
        },
      ],
      [plan()],
      "2026-01",
    );
    expect(summary.invoiceCents).toBe(20000 + 3333);
    expect(summary.futureInstallmentsCents).toBe(6667);
    expect(summary.committedCents).toBe(30000);
    expect(summary.freeLimitCents).toBe(470000);
  });

  it("limite livre nunca fica negativo", () => {
    const card = {
      id: "c1",
      name: "X",
      bank: null,
      limit_cents: 1000,
      closing_day: 10,
      due_day: 17,
    };
    const summary = cardSummary(card, [], [plan()], "2026-01");
    expect(summary.freeLimitCents).toBe(0);
    expect(summary.committedRatio).toBeGreaterThan(1);
  });
});

describe("dashboard sem dupla contagem", () => {
  const data: FinanceData = {
    ...empty,
    incomes: [
      {
        id: "i1",
        date: "2026-01-05",
        description: "Salário",
        category: "Salário",
        source: "Empresa",
        amount_cents: 500000,
        status: "received",
      },
      {
        id: "i2",
        date: "2026-01-20",
        description: "Freela",
        category: "Freelance",
        source: null,
        amount_cents: 100000,
        status: "pending",
      },
    ],
    expenses: [
      {
        id: "e1",
        date: "2026-01-06",
        description: "Aluguel",
        category: "Moradia",
        kind: "fixed",
        payment_method: "Pix",
        amount_cents: 150000,
        due_date: "2026-01-10",
        status: "paid",
      },
    ],
    cards: [
      {
        id: "c1",
        name: "Nubank",
        bank: "Nu",
        limit_cents: 500000,
        closing_day: 10,
        due_day: 17,
      },
    ],
    cardPurchases: [
      {
        id: "b1",
        date: "2026-01-05",
        description: "Mercado",
        card_id: "c1",
        amount_cents: 20000,
        category: "Alimentação",
        note: null,
        invoice_month: "2026-01",
      },
    ],
    installmentPlans: [
      plan(),
      plan({
        id: "p2",
        description: "Curso",
        card_id: null,
        payment_method: "Boleto",
        category: "Educação",
        total_cents: 60000,
        installments_count: 6,
      }),
    ],
    goals: [
      {
        id: "g1",
        name: "Reserva",
        target_cents: 1000000,
        saved_cents: 250000,
        saved_this_month_cents: 50000,
        deadline: null,
      },
    ],
  };

  it("compromissos = diretas + fatura + parcelas fora de cartão", () => {
    const s = dashboardSummary(data, "2026-01");
    expect(s.incomeReceivedCents).toBe(500000); // pendente não conta
    expect(s.incomePendingCents).toBe(100000);
    expect(s.cardInvoicesCents).toBe(23333);
    expect(s.nonCardInstallmentsCents).toBe(10000);
    expect(s.commitmentsCents).toBe(150000 + 23333 + 10000);
    expect(s.projectedBalanceCents).toBe(500000 - 183333);
    expect(s.incomeCommittedRatio).toBeCloseTo(183333 / 500000);
    expect(s.savedThisMonthCents).toBe(50000);
  });

  it("previsão projeta os meses seguintes", () => {
    const rows = forecast(data, "2026-01", 3);
    expect(rows.map((r) => r.monthKey)).toEqual([
      "2026-01",
      "2026-02",
      "2026-03",
    ]);
    // Fevereiro: parcela cartão 3333 + boleto 10000, sem outras despesas
    expect(rows[1]?.commitmentsCents).toBe(13333);
    // Março: última parcela do cartão ajustada
    expect(rows[2]?.commitmentsCents).toBe(3334 + 10000);
  });

  it("relatório mensal e ranking de categorias", () => {
    const report = monthlyReport(data, 2026);
    expect(report[0]?.incomeReceivedCents).toBe(500000);
    expect(report[0]?.creditAndInstallmentsCents).toBe(33333);
    expect(report[0]?.resultCents).toBe(500000 - 183333);
    expect(report[1]?.accumulatedCents).toBe(
      (report[0]?.accumulatedCents ?? 0) + (report[1]?.resultCents ?? 0),
    );

    const ranking = categoryRanking(data, "2026-01");
    const compras = ranking.find((r) => r.category === "Compras");
    expect(compras?.monthCents).toBe(3333);
    // Acumulado NÃO usa o total do parcelamento (correção vs. planilha):
    // nenhuma parcela paga ainda, então acumulado da categoria é 0.
    expect(compras?.accumulatedCents).toBe(0);
  });
});

describe("metas", () => {
  it("progresso tem teto de 100%", () => {
    expect(
      goalProgress({
        id: "g",
        name: "X",
        target_cents: 1000,
        saved_cents: 1500,
        saved_this_month_cents: 0,
        deadline: null,
      }),
    ).toBe(1);
  });
});
