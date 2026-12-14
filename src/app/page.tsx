import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { formatBRL } from "@/lib/format";
import { PREMIUM_MONTHLY_CENTS, PREMIUM_YEARLY_CENTS } from "@/lib/plans";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow">Controle financeiro sem planilha</span>
              <h1>
                Quanto do seu salário já está comprometido nos próximos
                meses?
              </h1>
              <p className="lead">
                O Fluxa junta entradas, contas, cartões, parcelas e metas e
                mostra — antes da fatura fechar — quanto da sua renda já tem
                destino. Sem conectar no banco e sem pedir senha de banco.
              </p>
              <div className="cta-row">
                <Link className="btn btn-accent" href="/criar-conta">
                  Criar conta grátis
                </Link>
                <Link className="btn btn-ghost" href="/planos">
                  Ver planos
                </Link>
              </div>
              <p className="muted small">
                Grátis para começar, sem cartão de crédito. Premium fundador{" "}
                {formatBRL(PREMIUM_MONTHLY_CENTS)}/mês ou{" "}
                {formatBRL(PREMIUM_YEARLY_CENTS)}/ano, com garantia de 7 dias.
              </p>
            </div>
            <div className="preview" aria-label="Exemplo ilustrativo do painel do Fluxa">
              <h3>Exemplo ilustrativo</h3>
              <p className="muted" style={{ color: "#a7c4ce" }}>
                Renda comprometida neste mês
              </p>
              <p className="big">62,4%</p>
              <div className="bar-track" aria-hidden="true">
                <div className="bar-fill" style={{ width: "62.4%" }} />
              </div>
              <div className="preview-rows">
                <div><span>Receitas do mês</span><strong>R$ 5.200,00</strong></div>
                <div><span>Contas e compromissos</span><strong>R$ 3.244,80</strong></div>
                <div><span>Faturas de cartão</span><strong>R$ 1.180,30</strong></div>
                <div><span>Saldo projetado</span><strong>R$ 1.955,20</strong></div>
                <div><span>Parcelas acabam em</span><strong>agosto/2026</strong></div>
              </div>
              <p className="small" style={{ color: "#a7c4ce" }}>
                Valores fictícios só para mostrar a tela. Os seus números vêm
                dos seus lançamentos.
              </p>
            </div>
          </div>
        </section>

        <section className="section" id="como-funciona">
          <div className="container">
            <h2>Como funciona</h2>
            <div className="grid-3">
              <article className="card">
                <div className="step-num">1</div>
                <h3>Cadastre cartões e metas</h3>
                <p>
                  Informe limite, dia de fechamento e vencimento de cada
                  cartão. É isso que permite prever em qual fatura cada
                  compra cai.
                </p>
              </article>
              <article className="card">
                <div className="step-num">2</div>
                <h3>Lance cada gasto uma única vez</h3>
                <p>
                  Compra à vista no cartão entra em “compras 1x”. Compra em
                  2x ou mais entra em “parcelamentos”. Nada é contado duas
                  vezes.
                </p>
              </article>
              <article className="card">
                <div className="step-num">3</div>
                <h3>Enxergue os próximos meses</h3>
                <p>
                  Veja o comprometimento mês a mês, o limite livre estimado
                  de cada cartão e quando as parcelas finalmente acabam.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <h2>Feito para quem vive de parcela em parcela</h2>
            <div className="grid-3">
              <article className="card">
                <h3>Previsão de parcelas</h3>
                <p>
                  Projeção mês a mês de tudo que já está parcelado — cartão,
                  boleto, Pix ou financiamento — com ajuste de centavos na
                  última parcela.
                </p>
              </article>
              <article className="card">
                <h3>Fatura sem surpresa</h3>
                <p>
                  Comprou depois do fechamento? O Fluxa joga para a fatura
                  certa automaticamente e estima quanto do limite ainda está
                  livre.
                </p>
              </article>
              <article className="card">
                <h3>Metas com progresso</h3>
                <p>
                  Reserva, viagem, entrada do carro: acompanhe quanto já
                  guardou, quanto falta e quanto guardou neste mês.
                </p>
              </article>
            </div>
            <p className="muted">
              Sem promessa milagrosa: o Fluxa não “quita suas dívidas”. Ele
              organiza e prevê, para você decidir com os números na frente.
            </p>
            <div className="cta-row">
              <Link className="btn" href="/criar-conta">
                Começar grátis
              </Link>
              <Link className="btn btn-ghost" href="/planos">
                Comparar grátis e Premium
              </Link>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <h2>Perguntas frequentes</h2>
            <details className="faq">
              <summary>Preciso conectar minha conta do banco?</summary>
              <p>
                Não. Você lança receitas, despesas, compras e parcelas
                manualmente — o Fluxa nunca pede senha de banco.
              </p>
            </details>
            <details className="faq">
              <summary>Qual a diferença entre compra 1x e parcelamento?</summary>
              <p>
                Compra à vista no cartão (1x) entra na fatura do mês certo
                pelo dia de fechamento. Qualquer compra em 2x ou mais entra
                em parcelamentos e aparece na projeção dos próximos meses.
                Registrar cada gasto uma única vez evita dupla contagem.
              </p>
            </details>
            <details className="faq">
              <summary>O plano grátis é grátis mesmo?</summary>
              <p>
                Sim, sem cartão de crédito: 1 cartão, até 2 metas e previsão
                de 3 meses. O Premium libera cartões e metas ilimitados,
                previsão de 12 meses, relatórios e exportação dos seus
                dados.
              </p>
            </details>
            <details className="faq">
              <summary>Como pago o Premium? Posso cancelar?</summary>
              <p>
                Pix ou cartão, numa página de pagamento segura do nosso
                meio de pagamento. Você pode cancelar quando quiser e o
                Premium continua até o fim do período já pago. Se desistir
                em até 7 dias da compra, devolvemos o valor.
              </p>
            </details>
            <details className="faq">
              <summary>Meus dados ficam onde?</summary>
              <p>
                Na sua conta, com acesso protegido por login. Você pode
                exportar seus dados (Premium) e excluir a conta quando
                quiser. Veja a{" "}
                <Link href="/privacidade">política de privacidade</Link>.
              </p>
            </details>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
