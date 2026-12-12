import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/requireAuth";
import { createClient } from "@/lib/supabase/server";

function config() {
  const apiUrl = process.env.KRAST7_API_URL;
  const secret = process.env.KRAST7_INTEGRATION_SECRET;
  if (!apiUrl || !secret) return null;
  return { apiUrl, secret };
}

type DemandaRow = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  end_time: string | null;
  client_id: string | null;
  krast7_tarefa_id: string | null;
};

/** Envia UMA demanda ao KRAST7 como tarefa (só se o cliente tiver CNPJ). */
export async function POST(req: NextRequest) {
  const { response: authError } = await requireUser();
  if (authError) return authError;
  const cfg = config();
  if (!cfg) return NextResponse.json({ error: "Integração com o KRAST7 não configurada" }, { status: 500 });

  const { demandaId } = await req.json().catch(() => ({}));
  if (typeof demandaId !== "string" || !demandaId) {
    return NextResponse.json({ error: "demanda inválida" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: demanda } = await supabase
    .from("demandas")
    .select("id, title, description, due_date, end_time, client_id, krast7_tarefa_id")
    .eq("id", demandaId)
    .single<DemandaRow>();
  if (!demanda) return NextResponse.json({ error: "Demanda não encontrada" }, { status: 404 });
  if (demanda.krast7_tarefa_id) {
    return NextResponse.json({ id: demanda.krast7_tarefa_id, jaEnviada: true });
  }
  if (!demanda.client_id) {
    return NextResponse.json({ error: "Vincule a demanda a um cliente antes de enviar" }, { status: 400 });
  }

  const { data: client } = await supabase
    .from("clients")
    .select("cnpj")
    .eq("id", demanda.client_id)
    .single<{ cnpj: string | null }>();
  const cnpj = (client?.cnpj ?? "").replace(/\D/g, "");
  if (cnpj.length !== 14) {
    return NextResponse.json({ error: "O cliente não tem CNPJ cadastrado" }, { status: 400 });
  }

  // Data do prazo no fuso da Bahia (UTC-3); sem horário vira 00:00 (= "sem hora" na agenda).
  const prazo = demanda.due_date ? `${demanda.due_date}T${demanda.end_time || "00:00"}:00-03:00` : null;

  let res: Response;
  try {
    res = await fetch(`${cfg.apiUrl}/api/ingest/tarefas`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-integration-secret": cfg.secret },
      body: JSON.stringify({
        axisId: demanda.id,
        titulo: demanda.title,
        descricao: demanda.description,
        cnpj,
        prazo,
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Falha ao conectar com o KRAST7" }, { status: 502 });
  }

  if (res.status === 404) {
    return NextResponse.json({ error: "Essa empresa não foi encontrada no KRAST7 (confira o CNPJ)" }, { status: 404 });
  }
  if (!res.ok) {
    return NextResponse.json({ error: "O KRAST7 não aceitou a tarefa" }, { status: 502 });
  }

  const { id } = (await res.json()) as { id: string };
  await supabase
    .from("demandas")
    .update({ krast7_tarefa_id: id, krast7_sent_at: new Date().toISOString() })
    .eq("id", demanda.id);

  return NextResponse.json({ id });
}

/** Reflete no KRAST7 a conclusão/reabertura de uma demanda já enviada (só Axis → KRAST7). */
export async function PATCH(req: NextRequest) {
  const { response: authError } = await requireUser();
  if (authError) return authError;
  const cfg = config();
  if (!cfg) return NextResponse.json({ error: "Integração com o KRAST7 não configurada" }, { status: 500 });

  const { demandaId, concluida } = await req.json().catch(() => ({}));
  if (typeof demandaId !== "string" || typeof concluida !== "boolean") {
    return NextResponse.json({ error: "dados inválidos" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: demanda } = await supabase
    .from("demandas")
    .select("krast7_tarefa_id")
    .eq("id", demandaId)
    .single<{ krast7_tarefa_id: string | null }>();
  if (!demanda?.krast7_tarefa_id) {
    return NextResponse.json({ error: "Demanda não foi enviada ao KRAST7" }, { status: 400 });
  }

  try {
    const res = await fetch(`${cfg.apiUrl}/api/ingest/tarefas`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-integration-secret": cfg.secret },
      body: JSON.stringify({ id: demanda.krast7_tarefa_id, concluida }),
      cache: "no-store",
    });
    if (!res.ok) return NextResponse.json({ error: "O KRAST7 não atualizou a tarefa" }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Falha ao conectar com o KRAST7" }, { status: 502 });
  }
}
