import Link from "next/link";
import { Feedback } from "@/components/chrome";
import { getSessionData } from "@/lib/data";
import { supportEmail } from "@/lib/env";
import { isPremium } from "@/lib/plans";
import { cancelSubscription, deleteAccount, updateName } from "../actions";

export default async function ConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionData();
  const premium = isPremium(session.profile);

  return (
    <>
      <h1>Configurações</h1>
      <Feedback searchParams={params} />

      <section className="card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginTop: 0 }}>Conta</h2>
        <p className="muted">
          {session.configured
            ? `E-mail: ${session.email ?? "—"}`
            : "Modo demonstração, sem conta."}
        </p>
        <form action={updateName} className="actions">
          <div className="field" style={{ flex: 1, minWidth: 220 }}>
            <label htmlFor="name">Seu nome</label>
            <input
              id="name"
              name="name"
              defaultValue={session.profile?.name ?? ""}
              required
            />
          </div>
          <button className="btn btn-ghost" type="submit">
            Salvar nome
          </button>
        </form>
      </section>

      <section className="card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginTop: 0 }}>Assinatura</h2>
        <p>
          Plano atual:{" "}
          <strong>{premium ? "Premium" : "Grátis"}</strong>
          {premium && session.profile?.premium_until
            ? ` · período até ${new Date(session.profile.premium_until).toLocaleDateString("pt-BR")}`
            : ""}
          {session.profile?.subscription_status
            ? ` · status: ${session.profile.subscription_status}`
            : ""}
        </p>
        {premium ? (
          <>
            <p className="muted">
              Cancelar interrompe a renovação; o Premium continua até o fim
              do período já pago. Reembolso em até 7 dias da compra: peça
              pelo suporte ({supportEmail()}).
            </p>
            <form action={cancelSubscription}>
              <button className="btn btn-danger" type="submit">
                Cancelar renovação
              </button>
            </form>
          </>
        ) : (
          <Link className="btn btn-accent" href="/app/upgrade">
            Conhecer o Premium
          </Link>
        )}
      </section>

      <section className="card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginTop: 0 }}>Seus dados</h2>
        {premium ? (
          <p>
            <a className="btn btn-ghost" href="/api/exportar">
              Exportar meus dados (JSON)
            </a>
          </p>
        ) : (
          <p className="muted">
            Exportação de dados é um recurso Premium.{" "}
            <Link href="/app/upgrade">Fazer upgrade</Link>
          </p>
        )}
        <p className="muted small">
          Veja como tratamos seus dados na{" "}
          <Link href="/privacidade">política de privacidade</Link>.
        </p>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Excluir conta</h2>
        <p className="muted">
          Apaga sua conta e todos os lançamentos. A assinatura é cancelada
          junto. Essa ação não tem volta.
        </p>
        <form action={deleteAccount} className="actions">
          <div className="field" style={{ minWidth: 220 }}>
            <label htmlFor="confirm">Digite EXCLUIR para confirmar</label>
            <input id="confirm" name="confirm" autoComplete="off" required />
          </div>
          <button className="btn btn-danger" type="submit">
            Excluir minha conta
          </button>
        </form>
      </section>
    </>
  );
}
