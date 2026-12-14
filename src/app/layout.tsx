import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fluxa — seu dinheiro em movimento",
  description:
    "Descubra quanto da sua renda dos próximos meses já está comprometida em parcelas de cartão — antes da fatura fechar. Entradas, contas, cartões, parcelas e metas no celular.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
