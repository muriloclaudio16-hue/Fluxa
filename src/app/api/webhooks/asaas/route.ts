import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { addMonthsToDate } from "@/lib/finance";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Webhook do Asaas. Configure no painel do Asaas:
 * URL: https://SEU-DOMINIO/api/webhooks/asaas
 * Token: o mesmo valor de ASAAS_WEBHOOK_TOKEN (header asaas-access-token).
 * Eventos de cobrança e assinatura.
 */

interface AsaasWebhookPayload {
  event?: string;
  payment?: {
    id?: string;
    customer?: string;
    subscription?: string;
    value?: number;
    dueDate?: string;
    externalReference?: string;
  };
  subscription?: {
    id?: string;
    customer?: string;
    status?: string;
    externalReference?: string;
  };
}

function tokenOk(received: string | null): boolean {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!tokenOk(request.headers.get("asaas-access-token"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  }

  const payload = (await request.json().catch(() => null)) as
    | AsaasWebhookPayload
    | null;
  if (!payload?.event) {
    return NextResponse.json({ received: true });
  }

  const subscriptionId =
    payload.payment?.subscription ?? payload.subscription?.id ?? null;
  const customerId =
    payload.payment?.customer ?? payload.subscription?.customer ?? null;
  const externalReference =
    payload.payment?.externalReference ??
    payload.subscription?.externalReference ??
    null;

  let profile: {
    id: string;
    subscription_cycle: string | null;
    premium_until: string | null;
  } | null = null;

  const select = "id, subscription_cycle, premium_until";
  if (subscriptionId) {
    const { data } = await admin
      .from("profiles")
      .select(select)
      .eq("asaas_subscription_id", subscriptionId)
      .maybeSingle();
    profile = data;
  }
  if (!profile && customerId) {
    const { data } = await admin
      .from("profiles")
      .select(select)
      .eq("asaas_customer_id", customerId)
      .maybeSingle();
    profile = data;
  }
  if (!profile && externalReference) {
    const { data } = await admin
      .from("profiles")
      .select(select)
      .eq("id", externalReference)
      .maybeSingle();
    profile = data;
  }
  if (!profile) {
    // Evento de outra origem: confirma recebimento para o Asaas não reenviar.
    return NextResponse.json({ received: true, ignored: true });
  }

  const event = payload.event;
  const now = new Date();

  if (event === "PAYMENT_CONFIRMED" || event === "PAYMENT_RECEIVED") {
    const cycleMonths = profile.subscription_cycle === "yearly" ? 12 : 1;
    const baseDate =
      payload.payment?.dueDate ?? now.toISOString().slice(0, 10);
    const until = new Date(
      `${addMonthsToDate(baseDate, cycleMonths)}T23:59:59Z`,
    );
    // 3 dias de tolerância para compensação/atrasos curtos.
    until.setUTCDate(until.getUTCDate() + 3);
    const currentUntil = profile.premium_until
      ? new Date(profile.premium_until)
      : null;
    const premiumUntil =
      currentUntil && currentUntil > until ? currentUntil : until;
    await admin
      .from("profiles")
      .update({
        plan: "premium",
        premium_until: premiumUntil.toISOString(),
        subscription_status: "active",
        updated_at: now.toISOString(),
      })
      .eq("id", profile.id);
  } else if (event === "PAYMENT_OVERDUE") {
    await admin
      .from("profiles")
      .update({
        subscription_status: "overdue",
        updated_at: now.toISOString(),
      })
      .eq("id", profile.id);
    // Premium expira sozinho em premium_until se não pagar.
  } else if (
    event === "PAYMENT_REFUNDED" ||
    event === "PAYMENT_CHARGEBACK_REQUESTED"
  ) {
    // Reembolso (ex.: garantia de 7 dias): encerra o Premium.
    await admin
      .from("profiles")
      .update({
        plan: "free",
        premium_until: now.toISOString(),
        subscription_status: "refunded",
        updated_at: now.toISOString(),
      })
      .eq("id", profile.id);
  } else if (
    event === "SUBSCRIPTION_DELETED" ||
    event === "SUBSCRIPTION_INACTIVATED"
  ) {
    await admin
      .from("profiles")
      .update({
        subscription_status: "canceled",
        updated_at: now.toISOString(),
      })
      .eq("id", profile.id);
    // Mantém Premium até premium_until (período já pago).
  }

  return NextResponse.json({ received: true });
}
