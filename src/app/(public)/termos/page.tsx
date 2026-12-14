import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { supportEmail } from "@/lib/env";
import { formatBRL } from "@/lib/format";
import { PREMIUM_MONTHLY_CENTS, PREMIUM_YEARLY_CENTS } from "@/lib/plans";

export const metadata: Metadata = { title: "Termos de uso — Fluxa" };

export default function TermosPage() {
  const email = supportEmail();
  return (
    <>
      <SiteHeader />
      <main className="section">
        <div className="container legal">
          <h1>Termos de uso</h1>
          <p className="alert alert-info">
            Texto-base para lançamento. Antes de vender, peça a revisão de um
            advogado e complete os dados do responsável (nome/razão social,
            CPF/CNPJ e endereço) nas variáveis do site.
          </p>
          <h2>1. O que é o Fluxa</h2>
          <p>
            O Fluxa é uma ferramenta de organização e previsão financeira
            pessoal. Você registra receitas, despesas, cartões, compras,
            parcelamentos e metas, e o sistema calcula saldos projetados,
            faturas estimadas e comprometimento futuro a partir dos dados que
            você lançou. O Fluxa não é banco, não movimenta dinheiro, não
            concede crédito e não presta consultoria financeira
            personalizada.
          </p>
          <h2>2. Sua conta</h2>
          <p>
            Você é responsável por manter sua senha em sigilo e pelos
            lançamentos feitos na sua conta. Nunca pediremos sua senha de
            banco. Você pode excluir sua conta a qualquer momento nas
            configurações; a exclusão apaga seus dados do serviço.
          </p>
          <h2>3. Planos e pagamento</h2>
          <p>
            O plano grátis tem limites de uso (1 cartão, até 2 metas e
            previsão de 3 meses). O Premium fundador custa{" "}
            {formatBRL(PREMIUM_MONTHLY_CENTS)}/mês ou{" "}
            {formatBRL(PREMIUM_YEARLY_CENTS)}/ano, pagos via Pix ou cartão
            por meio de pagamento terceirizado, com renovação automática ao
            fim de cada período. Preços podem mudar para novas contratações,
            com aviso prévio; períodos já pagos não são reprecificados.
          </p>
          <h2>4. Cancelamento e reembolso</h2>
          <p>
            Você pode cancelar a renovação a qualquer momento nas
            configurações; o acesso Premium continua até o fim do período já
            pago. Em até 7 dias corridos da compra, você pode desistir e
            pedir reembolso integral pelo e-mail de suporte, conforme o
            direito de arrependimento do Código de Defesa do Consumidor.
          </p>
          <h2>5. Limitações</h2>
          <p>
            Cálculos dependem dos dados lançados. Limite livre de cartão,
            faturas e previsões são estimativas e podem divergir do seu
            banco (juros, anuidades, estornos e compras não lançadas, por
            exemplo). Confira sempre os valores oficiais no seu banco antes
            de tomar decisões.
          </p>
          <h2>6. Uso aceitável</h2>
          <p>
            Não use o serviço para fins ilícitos, não tente acessar dados de
            terceiros e não sobrecarregue a infraestrutura. Contas que
            violarem estes termos podem ser suspensas.
          </p>
          <h2>7. Suporte e contato</h2>
          <p>
            Dúvidas, cancelamento e reembolso:{" "}
            <a href={`mailto:${email}`}>{email}</a>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
