"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { cancelAsaasSubscription } from "@/lib/asaas";
import { supabaseConfigured } from "@/lib/env";
import { invoiceMonthForPurchase } from "@/lib/finance";
import { parseBRLToCents } from "@/lib/format";
import { PLAN_LIMITS, effectivePlan } from "@/lib/plans";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");
const textSchema = z.string().trim().min(1).max(160);

function fail(path: string, message: string): never {
  redirect(`${path}?erro=${encodeURIComponent(message)}`);
}

function ok(path: string, message: string): never {
  revalidatePath("/app", "layout");
  redirect(`${path}?ok=${encodeURIComponent(message)}`);
}

async function requireUser(path: string) {
  if (!supabaseConfigured()) {
    fail(path, "Backend ainda não configurado. Veja o README do projeto.");
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  return { supabase, user };
}

async function getProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<Profile | null> {
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  return (data as Profile | null) ?? null;
}

function money(form: FormData, field: string, path: string): number {
  const cents = parseBRLToCents(String(form.get(field) ?? ""));
  if (cents === null || cents <= 0) fail(path, "Informe um valor válido maior que zero.");
  return cents;
}

function friendlyDbError(error: { message: string } | null, path: string) {
  if (!error) return;
  if (error.message.includes("FREE_PLAN_CARD_LIMIT")) {
    fail(path, "O plano grátis permite 1 cartão. Faça upgrade para cadastrar mais.");
  }
  if (error.message.includes("FREE_PLAN_GOAL_LIMIT")) {
    fail(path, "O plano grátis permite 2 metas. Faça upgrade para criar mais.");
  }
  fail(path, "Não foi possível salvar. Confira os dados e tente de novo.");
}

// ---------- receitas ----------
export async function saveIncome(form: FormData) {
  const path = "/app/receitas";
  const { supabase, user } = await requireUser(path);
  const parsed = z
    .object({
      date: dateSchema,
      description: textSchema,
      category: textSchema,
      source: z.string().trim().max(120).optional(),
      status: z.enum(["received", "pending"]),
    })
    .safeParse({
      date: form.get("date"),
      description: form.get("description"),
      category: form.get("category"),
      source: form.get("source") || undefined,
      status: form.get("status"),
    });
  if (!parsed.success) fail(path, "Confira data, descrição e categoria.");
  const row = {
    user_id: user.id,
    ...parsed.data,
    source: parsed.data.source || null,
    amount_cents: money(form, "amount", path),
  };
  const id = String(form.get("id") ?? "");
  const { error } = id
    ? await supabase.from("incomes").update(row).eq("id", id)
    : await supabase.from("incomes").insert(row);
  friendlyDbError(error, path);
  ok(path, id ? "Receita atualizada." : "Receita lançada.");
}

export async function deleteIncome(form: FormData) {
  const path = "/app/receitas";
  const { supabase } = await requireUser(path);
  const { error } = await supabase
    .from("incomes")
    .delete()
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Receita excluída.");
}

// ---------- despesas ----------
export async function saveExpense(form: FormData) {
  const path = "/app/despesas";
  const { supabase, user } = await requireUser(path);
  const dueDate = String(form.get("due_date") ?? "");
  const parsed = z
    .object({
      date: dateSchema,
      description: textSchema,
      category: textSchema,
      kind: z.enum(["fixed", "variable"]),
      payment_method: textSchema,
      status: z.enum(["paid", "pending"]),
    })
    .safeParse({
      date: form.get("date"),
      description: form.get("description"),
      category: form.get("category"),
      kind: form.get("kind"),
      payment_method: form.get("payment_method"),
      status: form.get("status"),
    });
  if (!parsed.success) fail(path, "Confira os campos da despesa.");
  if (dueDate && !dateSchema.safeParse(dueDate).success) {
    fail(path, "Vencimento inválido.");
  }
  const row = {
    user_id: user.id,
    ...parsed.data,
    due_date: dueDate || null,
    amount_cents: money(form, "amount", path),
  };
  const id = String(form.get("id") ?? "");
  const { error } = id
    ? await supabase.from("expenses").update(row).eq("id", id)
    : await supabase.from("expenses").insert(row);
  friendlyDbError(error, path);
  ok(path, id ? "Despesa atualizada." : "Despesa lançada.");
}

export async function deleteExpense(form: FormData) {
  const path = "/app/despesas";
  const { supabase } = await requireUser(path);
  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Despesa excluída.");
}

// ---------- cartões ----------
export async function saveCard(form: FormData) {
  const path = "/app/cartoes";
  const { supabase, user } = await requireUser(path);
  const parsed = z
    .object({
      name: textSchema,
      bank: z.string().trim().max(80).optional(),
      closing_day: z.coerce.number().int().min(1).max(31),
      due_day: z.coerce.number().int().min(1).max(31),
    })
    .safeParse({
      name: form.get("name"),
      bank: form.get("bank") || undefined,
      closing_day: form.get("closing_day"),
      due_day: form.get("due_day"),
    });
  if (!parsed.success) fail(path, "Confira nome e dias de fechamento/vencimento.");
  const id = String(form.get("id") ?? "");
  if (!id) {
    const profile = await getProfile(supabase, user.id);
    const limits = PLAN_LIMITS[effectivePlan(profile)];
    const { count } = await supabase
      .from("cards")
      .select("id", { count: "exact", head: true });
    if ((count ?? 0) >= limits.maxCards) {
      fail(path, "O plano grátis permite 1 cartão. Faça upgrade para cadastrar mais.");
    }
  }
  const limitCents = parseBRLToCents(String(form.get("limit") ?? ""));
  if (limitCents === null) fail(path, "Informe o limite do cartão.");
  const row = {
    user_id: user.id,
    name: parsed.data.name,
    bank: parsed.data.bank || null,
    closing_day: parsed.data.closing_day,
    due_day: parsed.data.due_day,
    limit_cents: limitCents,
  };
  const { error } = id
    ? await supabase.from("cards").update(row).eq("id", id)
    : await supabase.from("cards").insert(row);
  friendlyDbError(error, path);
  ok(path, id ? "Cartão atualizado." : "Cartão cadastrado.");
}

export async function deleteCard(form: FormData) {
  const path = "/app/cartoes";
  const { supabase } = await requireUser(path);
  const { error } = await supabase
    .from("cards")
    .delete()
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Cartão excluído (compras 1x dele também saem).");
}

// ---------- compras 1x no cartão ----------
export async function saveCardPurchase(form: FormData) {
  const path = "/app/cartoes";
  const { supabase, user } = await requireUser(path);
  const parsed = z
    .object({
      date: dateSchema,
      description: textSchema,
      card_id: z.string().uuid(),
      category: textSchema,
      note: z.string().trim().max(200).optional(),
    })
    .safeParse({
      date: form.get("date"),
      description: form.get("description"),
      card_id: form.get("card_id"),
      category: form.get("category"),
      note: form.get("note") || undefined,
    });
  if (!parsed.success) fail(path, "Confira a compra e escolha um cartão.");
  const { data: card } = await supabase
    .from("cards")
    .select("closing_day")
    .eq("id", parsed.data.card_id)
    .single();
  if (!card) fail(path, "Cartão não encontrado.");
  const row = {
    user_id: user.id,
    ...parsed.data,
    note: parsed.data.note || null,
    amount_cents: money(form, "amount", path),
    invoice_month: invoiceMonthForPurchase(
      parsed.data.date,
      card.closing_day as number,
    ),
  };
  const id = String(form.get("id") ?? "");
  const { error } = id
    ? await supabase.from("card_purchases").update(row).eq("id", id)
    : await supabase.from("card_purchases").insert(row);
  friendlyDbError(error, path);
  ok(path, "Compra registrada na fatura certa.");
}

export async function deleteCardPurchase(form: FormData) {
  const path = "/app/cartoes";
  const { supabase } = await requireUser(path);
  const { error } = await supabase
    .from("card_purchases")
    .delete()
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Compra excluída.");
}

// ---------- parcelamentos ----------
export async function saveInstallmentPlan(form: FormData) {
  const path = "/app/cartoes";
  const { supabase, user } = await requireUser(path);
  const cardId = String(form.get("card_id") ?? "");
  const parsed = z
    .object({
      description: textSchema,
      category: textSchema,
      payment_method: textSchema,
      installments_count: z.coerce.number().int().min(2).max(120),
      first_due_date: dateSchema,
      paid_count: z.coerce.number().int().min(0).max(120),
    })
    .safeParse({
      description: form.get("description"),
      category: form.get("category"),
      payment_method: form.get("payment_method"),
      installments_count: form.get("installments_count"),
      first_due_date: form.get("first_due_date"),
      paid_count: form.get("paid_count") || 0,
    });
  if (!parsed.success) fail(path, "Confira os campos do parcelamento.");
  if (parsed.data.paid_count > parsed.data.installments_count) {
    fail(path, "Parcelas pagas não podem passar do total de parcelas.");
  }
  const totalCents = money(form, "total", path);
  if (totalCents < parsed.data.installments_count) {
    fail(path, "Valor total pequeno demais para essa quantidade de parcelas.");
  }
  let paymentMethod = parsed.data.payment_method;
  if (cardId) {
    const { data: card } = await supabase
      .from("cards")
      .select("name")
      .eq("id", cardId)
      .single();
    if (!card) fail(path, "Cartão não encontrado.");
    paymentMethod = card.name as string;
  }
  const row = {
    user_id: user.id,
    description: parsed.data.description,
    category: parsed.data.category,
    payment_method: paymentMethod,
    card_id: cardId || null,
    total_cents: totalCents,
    installments_count: parsed.data.installments_count,
    first_due_date: parsed.data.first_due_date,
    paid_count: parsed.data.paid_count,
  };
  const id = String(form.get("id") ?? "");
  const { error } = id
    ? await supabase.from("installment_plans").update(row).eq("id", id)
    : await supabase.from("installment_plans").insert(row);
  friendlyDbError(error, path);
  ok(path, id ? "Parcelamento atualizado." : "Parcelamento registrado.");
}

export async function updatePaidCount(form: FormData) {
  const path = "/app/cartoes";
  const { supabase } = await requireUser(path);
  const paid = Number(form.get("paid_count"));
  const total = Number(form.get("installments_count"));
  if (!Number.isInteger(paid) || paid < 0 || paid > total) {
    fail(path, "Quantidade de parcelas pagas inválida.");
  }
  const { error } = await supabase
    .from("installment_plans")
    .update({ paid_count: paid })
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Parcelas pagas atualizadas.");
}

export async function deleteInstallmentPlan(form: FormData) {
  const path = "/app/cartoes";
  const { supabase } = await requireUser(path);
  const { error } = await supabase
    .from("installment_plans")
    .delete()
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Parcelamento excluído.");
}

// ---------- metas ----------
export async function saveGoal(form: FormData) {
  const path = "/app/metas";
  const { supabase, user } = await requireUser(path);
  const deadline = String(form.get("deadline") ?? "");
  const name = textSchema.safeParse(form.get("name"));
  if (!name.success) fail(path, "Dê um nome para a meta.");
  if (deadline && !dateSchema.safeParse(deadline).success) {
    fail(path, "Prazo inválido.");
  }
  const id = String(form.get("id") ?? "");
  if (!id) {
    const profile = await getProfile(supabase, user.id);
    const limits = PLAN_LIMITS[effectivePlan(profile)];
    const { count } = await supabase
      .from("goals")
      .select("id", { count: "exact", head: true });
    if ((count ?? 0) >= limits.maxGoals) {
      fail(path, "O plano grátis permite 2 metas. Faça upgrade para criar mais.");
    }
  }
  const saved = parseBRLToCents(String(form.get("saved") ?? "0")) ?? 0;
  const savedMonth =
    parseBRLToCents(String(form.get("saved_this_month") ?? "0")) ?? 0;
  const row = {
    user_id: user.id,
    name: name.data,
    target_cents: money(form, "target", path),
    saved_cents: saved,
    saved_this_month_cents: savedMonth,
    deadline: deadline || null,
  };
  const { error } = id
    ? await supabase.from("goals").update(row).eq("id", id)
    : await supabase.from("goals").insert(row);
  friendlyDbError(error, path);
  ok(path, id ? "Meta atualizada." : "Meta criada.");
}

export async function contributeGoal(form: FormData) {
  const path = "/app/metas";
  const { supabase } = await requireUser(path);
  const amount = money(form, "amount", path);
  const { data: goal } = await supabase
    .from("goals")
    .select("saved_cents, saved_this_month_cents")
    .eq("id", String(form.get("id")))
    .single();
  if (!goal) fail(path, "Meta não encontrada.");
  const { error } = await supabase
    .from("goals")
    .update({
      saved_cents: (goal.saved_cents as number) + amount,
      saved_this_month_cents:
        (goal.saved_this_month_cents as number) + amount,
    })
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Valor guardado na meta.");
}

export async function deleteGoal(form: FormData) {
  const path = "/app/metas";
  const { supabase } = await requireUser(path);
  const { error } = await supabase
    .from("goals")
    .delete()
    .eq("id", String(form.get("id")));
  friendlyDbError(error, path);
  ok(path, "Meta excluída.");
}

// ---------- conta / assinatura ----------
export async function signOut() {
  if (supabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function updateName(form: FormData) {
  const path = "/app/configuracoes";
  const { supabase, user } = await requireUser(path);
  const name = z.string().trim().min(1).max(120).safeParse(form.get("name"));
  if (!name.success) fail(path, "Informe seu nome.");
  const { error } = await supabase
    .from("profiles")
    .update({ name: name.data })
    .eq("id", user.id);
  friendlyDbError(error, path);
  ok(path, "Nome atualizado.");
}

export async function cancelSubscription() {
  const path = "/app/configuracoes";
  const { supabase, user } = await requireUser(path);
  const profile = await getProfile(supabase, user.id);
  if (!profile?.asaas_subscription_id) {
    fail(path, "Nenhuma assinatura ativa encontrada.");
  }
  try {
    await cancelAsaasSubscription(profile.asaas_subscription_id);
  } catch {
    fail(
      path,
      "Não conseguimos cancelar agora no meio de pagamento. Tente de novo ou fale com o suporte.",
    );
  }
  const admin = createAdminClient();
  if (admin) {
    await admin
      .from("profiles")
      .update({ subscription_status: "canceled" })
      .eq("id", user.id);
  }
  ok(
    path,
    "Assinatura cancelada. O Premium continua até o fim do período já pago.",
  );
}

export async function deleteAccount(form: FormData) {
  const path = "/app/configuracoes";
  const { supabase, user } = await requireUser(path);
  if (String(form.get("confirm") ?? "") !== "EXCLUIR") {
    fail(path, "Digite EXCLUIR para confirmar a exclusão da conta.");
  }
  const profile = await getProfile(supabase, user.id);
  if (profile?.asaas_subscription_id) {
    await cancelAsaasSubscription(profile.asaas_subscription_id).catch(
      () => undefined,
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    fail(
      path,
      "Exclusão automática indisponível nesta configuração. Peça pelo e-mail de suporte.",
    );
  }
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) fail(path, "Não foi possível excluir agora. Fale com o suporte.");
  await supabase.auth.signOut().catch(() => undefined);
  redirect("/?conta-excluida=1");
}
