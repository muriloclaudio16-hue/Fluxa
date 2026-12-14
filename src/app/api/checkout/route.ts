import { NextResponse, type NextRequest } from "next/server";
import {
  createAsaasCustomer,
  createAsaasSubscription,
  firstPaymentInvoiceUrl,
  type BillingCycle,
} from "@/lib/asaas";
import { asaasConfigured, siteUrl, supabaseConfigured } from "@/lib/env";
import {
  PREMIUM_MONTHLY_CENTS,
  PREMIUM_YEARLY_CENTS,
  isPremium,
} from "@/lib/plans";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

function backToUpgrade(message: string) {
  return NextResponse.redirect(
    `${siteUrl()}/app/upgrade?erro=${encodeURIComponent(message)}`,
    303,
  );
}

export async function POST(request: NextRequest) {
  if (!supabaseConfigured()) {
    return backToUpgrade(
      "Backend ainda não configurado. Veja o README do projeto.",
    );
  }
  if (!asaasConfigured()) {
    return backToUpgrade(
      "Pagamento ainda não configurado pelo dono do Fluxa. Nenhuma cobrança foi feita.",
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    return backToUpgrade(
      "Configuração do servidor incompleta (chave de serviço ausente). Nenhuma cobrança foi feita.",
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.redirect(`${siteUrl()}/entrar?next=/app/upgrade`, 303);
  }

  const form = await request.formData();
  const cycle: BillingCycle =
    form.get("cycle") === "yearly" ? "yearly" : "monthly";
  const name = String(form.get("name") ?? "").trim();
  const cpfCnpj = String(form.get("cpf_cnpj") ?? "").replace(/\D/g, "");
  if (name.length < 2) return backToUpgrade("Informe seu nome completo.");
  if (![11, 14].includes(cpfCnpj.length)) {
    return backToUpgrade("Informe um CPF ou CNPJ válido para a cobrança.");
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  const profile = profileData as Profile | null;
  if (isPremium(profile)) {
    return NextResponse.redirect(
      `${siteUrl()}/app/configuracoes?ok=${encodeURIComponent("Você já é Premium.")}`,
      303,
    );
  }

  try {
    let customerId = profile?.asaas_customer_id ?? null;
    if (!customerId) {
      const customer = await createAsaasCustomer({
        name,
        email: user.email,
        cpfCnpj,
        externalReference: user.id,
      });
      customerId = customer.id;
      await admin
        .from("profiles")
        .update({ asaas_customer_id: customerId, name })
        .eq("id", user.id);
    }

    const subscription = await createAsaasSubscription({
      customerId,
      cycle,
      valueCents:
        cycle === "monthly" ? PREMIUM_MONTHLY_CENTS : PREMIUM_YEARLY_CENTS,
      externalReference: user.id,
    });

    await admin
      .from("profiles")
      .update({
        asaas_subscription_id: subscription.id,
        subscription_cycle: cycle,
        subscription_status: "pending_payment",
      })
      .eq("id", user.id);

    const invoiceUrl = await firstPaymentInvoiceUrl(subscription.id);
    if (!invoiceUrl) {
      return backToUpgrade(
        "Assinatura criada, mas o link de pagamento ainda não ficou pronto. Aguarde um minuto e tente de novo, ou fale com o suporte.",
      );
    }
    // Página hospedada do Asaas: Pix ou cartão, sem dados de cartão aqui.
    return NextResponse.redirect(invoiceUrl, 303);
  } catch {
    return backToUpgrade(
      "Não conseguimos iniciar o pagamento agora. Nenhuma cobrança foi confirmada; tente de novo em instantes.",
    );
  }
}
