export type Plan = "free" | "premium";

export interface Profile {
  id: string;
  email: string;
  name: string | null;
  plan: Plan;
  premium_until: string | null;
  asaas_customer_id: string | null;
  asaas_subscription_id: string | null;
  subscription_cycle: "monthly" | "yearly" | null;
  subscription_status: string | null;
}

export interface Income {
  id: string;
  date: string; // yyyy-mm-dd
  description: string;
  category: string;
  source: string | null;
  amount_cents: number;
  status: "received" | "pending";
}

export interface Expense {
  id: string;
  date: string;
  description: string;
  category: string;
  kind: "fixed" | "variable";
  payment_method: string;
  amount_cents: number;
  due_date: string | null;
  status: "paid" | "pending";
}

export interface Card {
  id: string;
  name: string;
  bank: string | null;
  limit_cents: number;
  closing_day: number;
  due_day: number;
}

export interface CardPurchase {
  id: string;
  date: string;
  description: string;
  card_id: string;
  amount_cents: number;
  category: string;
  note: string | null;
  invoice_month: string; // yyyy-mm
}

export interface InstallmentPlan {
  id: string;
  description: string;
  card_id: string | null;
  payment_method: string;
  category: string;
  total_cents: number;
  installments_count: number;
  first_due_date: string;
  paid_count: number;
}

export interface Goal {
  id: string;
  name: string;
  target_cents: number;
  saved_cents: number;
  saved_this_month_cents: number;
  deadline: string | null;
}

export interface FinanceData {
  incomes: Income[];
  expenses: Expense[];
  cards: Card[];
  cardPurchases: CardPurchase[];
  installmentPlans: InstallmentPlan[];
  goals: Goal[];
}

export const INCOME_CATEGORIES = [
  "Salário",
  "Renda extra",
  "Freelance",
  "Comissões",
  "Outros",
] as const;

export const EXPENSE_CATEGORIES = [
  "Moradia",
  "Alimentação",
  "Transporte",
  "Saúde",
  "Lazer",
  "Educação",
  "Compras",
  "Assinaturas",
  "Outros",
] as const;

export const EXPENSE_PAYMENT_METHODS = [
  "Pix",
  "Débito",
  "Boleto",
  "Transferência",
  "Dinheiro",
] as const;

export const INSTALLMENT_PAYMENT_METHODS = [
  "Pix",
  "Boleto",
  "Débito",
  "Transferência",
  "Dinheiro",
  "Financiamento",
  "Outro",
] as const;
