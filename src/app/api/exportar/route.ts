import { NextResponse } from "next/server";
import { getSessionData } from "@/lib/data";
import { supabaseConfigured } from "@/lib/env";
import { isPremium } from "@/lib/plans";

export async function GET() {
  if (!supabaseConfigured()) {
    return NextResponse.json(
      { error: "Backend ainda não configurado." },
      { status: 503 },
    );
  }
  const session = await getSessionData();
  if (!session.userId) {
    return NextResponse.json({ error: "Faça login." }, { status: 401 });
  }
  if (!isPremium(session.profile)) {
    return NextResponse.json(
      { error: "Exportação é um recurso Premium." },
      { status: 403 },
    );
  }
  const payload = {
    exportado_em: new Date().toISOString(),
    email: session.email,
    dados: session.data,
  };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fluxa-meus-dados.json"',
    },
  });
}
