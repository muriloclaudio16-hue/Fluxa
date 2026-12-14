import "server-only";

/**
 * Integração Asaas (assinaturas).
 * Checkout hospedado: billingType UNDEFINED gera uma cobrança cuja página
 * do Asaas (invoiceUrl) deixa o pagador escolher Pix ou cartão — nenhum
 * dado de cartão passa pelo Fluxa. Valide o fluxo no sandbox antes de vender.
 * Docs: https://docs.asaas.com/docs/criando-uma-assinatura
 */

export type BillingCycle = "monthly" | "yearly";

function apiBase(): string {
  return (
    process.env.ASAAS_API_URL?.replace(/\/$/, "") ||
    "https://api-sandbox.asaas.com/v3"
  );
}

async function asaasFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const key = process.env.ASAAS_API_KEY;
  if (!key) throw new Error("ASAAS_NOT_CONFIGURED");
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      access_token: key,
      "User-Agent": "Fluxa/1.0",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`ASAAS_ERROR_${res.status}:${body.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

export interface AsaasCustomer {
  id: string;
}

export async function createAsaasCustomer(input: {
  name: string;
  email: string;
  cpfCnpj: string;
  externalReference: string;
}): Promise<AsaasCustomer> {
  return asaasFetch<AsaasCustomer>("/customers", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface AsaasSubscription {
  id: string;
  status: string;
}

export async function createAsaasSubscription(input: {
  customerId: string;
  cycle: BillingCycle;
  valueCents: number;
  externalReference: string;
}): Promise<AsaasSubscription> {
  const today = new Date();
  const nextDueDate = today.toISOString().slice(0, 10);
  return asaasFetch<AsaasSubscription>("/subscriptions", {
    method: "POST",
    body: JSON.stringify({
      customer: input.customerId,
      billingType: "UNDEFINED",
      value: input.valueCents / 100,
      nextDueDate,
      cycle: input.cycle === "monthly" ? "MONTHLY" : "YEARLY",
      description:
        input.cycle === "monthly"
          ? "Fluxa Premium (mensal)"
          : "Fluxa Premium (anual)",
      externalReference: input.externalReference,
    }),
  });
}

interface AsaasPaymentList {
  data: Array<{ id: string; invoiceUrl?: string; status: string }>;
}

export async function firstPaymentInvoiceUrl(
  subscriptionId: string,
): Promise<string | null> {
  const list = await asaasFetch<AsaasPaymentList>(
    `/subscriptions/${subscriptionId}/payments`,
  );
  const pending =
    list.data.find((p) => p.status === "PENDING") ?? list.data[0];
  return pending?.invoiceUrl ?? null;
}

export async function cancelAsaasSubscription(
  subscriptionId: string,
): Promise<void> {
  await asaasFetch(`/subscriptions/${subscriptionId}`, { method: "DELETE" });
}
