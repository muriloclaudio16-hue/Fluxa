import { supabaseConfigured } from "./env";
import { createClient } from "./supabase/server";
import type { FinanceData, Profile } from "./types";

export interface SessionData {
  configured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  data: FinanceData;
}

const EMPTY: FinanceData = {
  incomes: [],
  expenses: [],
  cards: [],
  cardPurchases: [],
  installmentPlans: [],
  goals: [],
};

/** Dados de exemplo exibidos apenas quando o backend não está configurado. */
export function demoData(): FinanceData {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const prev = new Date(y, now.getMonth() - 2, 10);
  const firstDue = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}-10`;
  return {
    incomes: [
      {
        id: "demo-i1",
        date: `${y}-${m}-05`,
        description: "Salário (exemplo)",
        category: "Salário",
        source: "Empresa",
        amount_cents: 520000,
        status: "received",
      },
    ],
    expenses: [
      {
        id: "demo-e1",
        date: `${y}-${m}-06`,
        description: "Aluguel (exemplo)",
        category: "Moradia",
        kind: "fixed",
        payment_method: "Pix",
        amount_cents: 160000,
        due_date: `${y}-${m}-10`,
        status: "pending",
      },
    ],
    cards: [
      {
        id: "demo-c1",
        name: "Cartão principal (exemplo)",
        bank: "Banco",
        limit_cents: 800000,
        closing_day: 10,
        due_day: 17,
      },
    ],
    cardPurchases: [
      {
        id: "demo-b1",
        date: `${y}-${m}-03`,
        description: "Mercado (exemplo)",
        card_id: "demo-c1",
        amount_cents: 64230,
        category: "Alimentação",
        note: null,
        invoice_month: `${y}-${m}`,
      },
    ],
    installmentPlans: [
      {
        id: "demo-p1",
        description: "Celular em 10x (exemplo)",
        card_id: "demo-c1",
        payment_method: "Cartão",
        category: "Compras",
        total_cents: 289900,
        installments_count: 10,
        first_due_date: firstDue,
        paid_count: 2,
      },
      {
        id: "demo-p2",
        description: "Curso em 6x no boleto (exemplo)",
        card_id: null,
        payment_method: "Boleto",
        category: "Educação",
        total_cents: 119400,
        installments_count: 6,
        first_due_date: firstDue,
        paid_count: 2,
      },
    ],
    goals: [
      {
        id: "demo-g1",
        name: "Reserva de emergência (exemplo)",
        target_cents: 1000000,
        saved_cents: 320000,
        saved_this_month_cents: 40000,
        deadline: null,
      },
    ],
  };
}

export async function getSessionData(): Promise<SessionData> {
  if (!supabaseConfigured()) {
    return {
      configured: false,
      userId: null,
      email: null,
      profile: null,
      data: demoData(),
    };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      configured: true,
      userId: null,
      email: null,
      profile: null,
      data: EMPTY,
    };
  }

  const [profileRes, incomes, expenses, cards, purchases, plans, goals] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("incomes").select("*").order("date", { ascending: false }),
      supabase.from("expenses").select("*").order("date", { ascending: false }),
      supabase.from("cards").select("*").order("created_at"),
      supabase
        .from("card_purchases")
        .select("*")
        .order("date", { ascending: false }),
      supabase
        .from("installment_plans")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("goals").select("*").order("created_at"),
    ]);

  return {
    configured: true,
    userId: user.id,
    email: user.email ?? null,
    profile: (profileRes.data as Profile | null) ?? null,
    data: {
      incomes: incomes.data ?? [],
      expenses: expenses.data ?? [],
      cards: cards.data ?? [],
      cardPurchases: purchases.data ?? [],
      installmentPlans: plans.data ?? [],
      goals: goals.data ?? [],
    },
  };
}
