import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-wrap card" style={{ textAlign: "center" }}>
      <h1>Página não encontrada</h1>
      <p className="muted">O endereço pode ter mudado ou nunca existiu.</p>
      <Link className="btn btn-accent" href="/">
        Voltar para o início
      </Link>
    </main>
  );
}
