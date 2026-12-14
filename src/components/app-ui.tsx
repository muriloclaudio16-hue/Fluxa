import Link from "next/link";
import { monthLabel } from "@/lib/finance";

export function MonthSelector({
  monthKey,
  action,
}: {
  monthKey: string;
  action: string;
}) {
  return (
    <form action={action} method="get" className="actions">
      <label htmlFor="mes" style={{ margin: 0 }}>
        Mês de análise
      </label>
      <input
        id="mes"
        name="mes"
        type="month"
        defaultValue={monthKey}
        style={{ width: "auto" }}
      />
      <button className="btn btn-ghost btn-sm" type="submit">
        Ver {monthLabel(monthKey)}
      </button>
    </form>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "positive" | "negative";
}) {
  return (
    <article className="card stat">
      <p className="label">{label}</p>
      <p className={`value ${tone ?? ""}`}>{value}</p>
      {hint ? <p className="muted small">{hint}</p> : null}
    </article>
  );
}

export function EmptyState({
  title,
  children,
  href,
  cta,
}: {
  title: string;
  children: React.ReactNode;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
      {href && cta ? (
        <Link className="btn btn-accent" href={href}>
          {cta}
        </Link>
      ) : null}
    </div>
  );
}

export function ProgressBar({ ratio }: { ratio: number }) {
  const pct = Math.min(100, Math.max(0, ratio * 100));
  const cls = ratio >= 1 ? "danger" : ratio >= 0.8 ? "warn" : "";
  return (
    <div
      className={`progress ${cls}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div style={{ width: `${pct}%` }} />
    </div>
  );
}
