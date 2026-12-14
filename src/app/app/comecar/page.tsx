import Link from "next/link";
import { getSessionData } from "@/lib/data";

export default async function ComecarPage() {
  const session = await getSessionData();
  const steps = [
    {
      done: session.data.cards.length > 0,
      title: "1. Cadastre seus cartões",
      text: "Nome, banco, limite, dia de fechamento e dia de vencimento. É o fechamento que decide em qual fatura cada compra cai.",
      href: "/app/cartoes",
      cta: "Cadastrar cartão",
    },
    {
      done: session.data.incomes.length > 0,
      title: "2. Lance suas receitas",
      text: "Salário, renda extra, freelance, comissões. Só entra no dashboard o que estiver como “Recebido”; pendentes ficam visíveis à parte.",
      href: "/app/receitas",
      cta: "Lançar receita",
    },
    {
      done: session.data.expenses.length > 0,
      title: "3. Lance contas e despesas",
      text: "Aluguel, mercado, transporte… Despesa pendente conta no mês do vencimento; paga, no mês do lançamento.",
      href: "/app/despesas",
      cta: "Lançar despesa",
    },
    {
      done: session.data.installmentPlans.length > 0,
      title: "4. Registre parcelamentos",
      text: "Regra de ouro: cada gasto uma única vez. Compra à vista no cartão = compras 1x. Compra em 2x ou mais = parcelamentos, com a quantidade de parcelas já pagas.",
      href: "/app/cartoes",
      cta: "Registrar parcelamento",
    },
    {
      done: session.data.goals.length > 0,
      title: "5. Crie uma meta",
      text: "Quanto quer guardar, quanto já guardou e quanto guardou neste mês. O progresso aparece no início.",
      href: "/app/metas",
      cta: "Criar meta",
    },
    {
      done: false,
      title: "6. Veja a previsão",
      text: "Quanto da renda dos próximos meses já está comprometida — e em que mês as parcelas acabam.",
      href: "/app/previsao",
      cta: "Ver previsão",
    },
  ];
  return (
    <>
      <h1>Começar aqui</h1>
      <p className="muted">
        Guia rápido, na ordem que faz o Fluxa funcionar. Campos que você
        preenche são os formulários; fatura, previsão, limite livre e
        percentuais são calculados automaticamente.
      </p>
      <div className="list">
        {steps.map((step) => (
          <article className="list-item" key={step.title}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <strong>
                {step.done ? "✅ " : ""}
                {step.title}
              </strong>
              <p className="muted" style={{ margin: "0.25rem 0 0" }}>
                {step.text}
              </p>
            </div>
            <Link className="btn btn-ghost btn-sm" href={step.href}>
              {step.cta}
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}
