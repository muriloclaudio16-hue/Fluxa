"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "recover" | "reset";

function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos. Confira e tente de novo.";
  }
  if (m.includes("already registered") || m.includes("already been registered")) {
    return "Este e-mail já tem conta. Tente entrar ou recuperar a senha.";
  }
  if (m.includes("email not confirmed")) {
    return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos.";
  }
  if (m.includes("password")) {
    return "Senha inválida: use pelo menos 8 caracteres.";
  }
  if (m.includes("fetch") || m.includes("network")) {
    return "O servidor de contas não respondeu. Verifique sua conexão e tente novamente; se persistir, fale com o suporte.";
  }
  return "Algo deu errado. Tente de novo em instantes ou fale com o suporte.";
}

export function AuthForm({
  mode,
  configured,
}: {
  mode: Mode;
  configured: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    if (!configured) {
      setError(
        "O servidor de contas ainda não foi configurado pelo dono do Fluxa. Veja o README do projeto.",
      );
      return;
    }
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const supabase = createClient();
    setLoading(true);
    try {
      if (mode === "signup") {
        const name = String(form.get("name") ?? "").trim();
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/app/comecar`,
          },
        });
        if (err) throw err;
        if (!data.session) {
          setInfo(
            "Conta criada! Enviamos um link de confirmação para seu e-mail. Clique nele para entrar.",
          );
          return;
        }
        router.push("/app/comecar");
        router.refresh();
      } else if (mode === "login") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
        const next = searchParams.get("next");
        router.push(next && next.startsWith("/app") ? next : "/app");
        router.refresh();
      } else if (mode === "recover") {
        const { error: err } = await supabase.auth.resetPasswordForEmail(
          email,
          {
            redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
          },
        );
        if (err) throw err;
        setInfo(
          "Se este e-mail tiver conta, enviamos um link para redefinir a senha.",
        );
      } else {
        const { error: err } = await supabase.auth.updateUser({ password });
        if (err) throw err;
        router.push("/app");
        router.refresh();
      }
    } catch (err) {
      setError(
        friendlyError(err instanceof Error ? err.message : String(err)),
      );
    } finally {
      setLoading(false);
    }
  }

  const titles: Record<Mode, string> = {
    login: "Entrar",
    signup: "Criar conta grátis",
    recover: "Recuperar senha",
    reset: "Nova senha",
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <h1>{titles[mode]}</h1>
      {mode === "signup" ? (
        <p className="muted">Comece grátis. Sem cartão de crédito.</p>
      ) : null}
      {error ? (
        <p className="alert alert-error" role="alert">{error}</p>
      ) : null}
      {info ? (
        <p className="alert alert-ok" role="status">{info}</p>
      ) : null}
      {!configured ? (
        <p className="alert alert-info">
          Ambiente sem backend configurado: a landing e os planos funcionam,
          mas cadastro/login só funcionam depois de configurar o Supabase
          (veja o README).
        </p>
      ) : null}

      {mode === "signup" ? (
        <div className="field">
          <label htmlFor="name">Seu nome</label>
          <input id="name" name="name" autoComplete="name" required />
        </div>
      ) : null}
      {mode !== "reset" ? (
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </div>
      ) : null}
      {mode !== "recover" ? (
        <div className="field">
          <label htmlFor="password">
            {mode === "reset" ? "Nova senha" : "Senha"}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={8}
            required
          />
          {mode !== "login" ? (
            <p className="muted small">Mínimo de 8 caracteres.</p>
          ) : null}
        </div>
      ) : null}
      {mode === "signup" ? (
        <div className="field">
          <label style={{ fontWeight: 400 }}>
            <input
              type="checkbox"
              required
              style={{ width: "auto", marginRight: "0.5rem" }}
            />
            Li e aceito os <Link href="/termos">termos de uso</Link> e a{" "}
            <Link href="/privacidade">política de privacidade</Link>.
          </label>
        </div>
      ) : null}
      <button className="btn btn-accent" type="submit" disabled={loading} style={{ width: "100%" }}>
        {loading ? "Aguarde…" : titles[mode]}
      </button>
      <p className="muted" style={{ marginTop: "1rem" }}>
        {mode === "login" ? (
          <>
            Ainda não tem conta? <Link href="/criar-conta">Criar grátis</Link>
            {" · "}
            <Link href="/recuperar-senha">Esqueci minha senha</Link>
          </>
        ) : mode === "signup" ? (
          <>
            Já tem conta? <Link href="/entrar">Entrar</Link>
          </>
        ) : (
          <Link href="/entrar">Voltar para entrar</Link>
        )}
      </p>
    </form>
  );
}
