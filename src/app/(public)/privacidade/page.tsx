import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { supportEmail } from "@/lib/env";

export const metadata: Metadata = { title: "Privacidade — Fluxa" };

export default function PrivacidadePage() {
  const email = supportEmail();
  return (
    <>
      <SiteHeader />
      <main className="section">
        <div className="container legal">
          <h1>Política de privacidade</h1>
          <p className="alert alert-info">
            Texto-base alinhado à LGPD para lançamento. Antes de vender, peça
            a revisão de um advogado e complete os dados do controlador e do
            encarregado (DPO), se aplicável.
          </p>
          <h2>Quais dados coletamos</h2>
          <ul>
            <li>
              <strong>Cadastro:</strong> nome e e-mail, e senha armazenada de
              forma protegida pelo provedor de autenticação.
            </li>
            <li>
              <strong>Dados financeiros lançados por você:</strong> receitas,
              despesas, cartões (nome, banco, limite e dias de
              fechamento/vencimento — nunca o número do cartão), compras,
              parcelamentos e metas.
            </li>
            <li>
              <strong>Pagamento:</strong> processado pelo meio de pagamento
              (Asaas). Para emitir a cobrança, nome, e-mail e CPF/CNPJ são
              enviados a ele; dados de cartão são digitados na página dele e
              não passam pelo Fluxa.
            </li>
          </ul>
          <h2>Para que usamos</h2>
          <p>
            Para operar sua conta, calcular suas previsões, processar a
            assinatura, dar suporte e cumprir obrigações legais. Não vendemos
            seus dados e não usamos seus lançamentos para publicidade.
          </p>
          <h2>Onde ficam e quem acessa</h2>
          <p>
            Os dados ficam em banco de dados com controle de acesso por
            usuário (cada conta só enxerga os próprios registros), hospedado
            por provedores de nuvem contratados para operar o serviço
            (hospedagem, banco de dados/autenticação e meio de pagamento).
          </p>
          <h2>Seus direitos (LGPD)</h2>
          <p>
            Você pode pedir acesso, correção, exportação e exclusão dos seus
            dados. A exclusão da conta pode ser feita nas configurações; a
            exportação está disponível no Premium. Para qualquer pedido,
            escreva para <a href={`mailto:${email}`}>{email}</a>.
          </p>
          <h2>Retenção</h2>
          <p>
            Mantemos seus dados enquanto sua conta existir. Após a exclusão,
            removemos os registros do serviço, ressalvadas obrigações legais
            de guarda (por exemplo, registros fiscais de pagamentos).
          </p>
          <h2>Segurança</h2>
          <p>
            Usamos conexão criptografada (HTTPS), senhas protegidas pelo
            provedor de autenticação e regras de acesso por usuário no banco
            de dados. Nenhum sistema é 100% imune; em caso de incidente
            relevante, comunicaremos os afetados e a ANPD conforme a lei.
          </p>
          <h2>Contato</h2>
          <p>
            Privacidade e dados pessoais:{" "}
            <a href={`mailto:${email}`}>{email}</a>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
