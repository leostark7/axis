"use client";

import Link from "next/link";
import { useClientStore } from "@/lib/clientStore";
import { Krast7Prazo, KRAST7_PRIORIDADE_LABEL } from "@/lib/krast7AgendaStore";
import { Landmark } from "lucide-react";

function onlyDigits(v: string | null) {
  return (v ?? "").replace(/\D/g, "");
}

export default function Krast7Chip({ prazo, compact = false }: { prazo: Krast7Prazo; compact?: boolean }) {
  const clients = useClientStore((s) => s.clients);
  const client = prazo.cnpj
    ? clients.find((c) => onlyDigits(c.cnpj) && onlyDigits(c.cnpj) === onlyDigits(prazo.cnpj))
    : undefined;
  const urgent = prazo.prioridade === "urgente" || prazo.prioridade === "alta";

  const body = (
    <div
      title={`KRAST7 · ${prazo.titulo}${prazo.empresaNome ? ` · ${prazo.empresaNome}` : ""} · prioridade ${KRAST7_PRIORIDADE_LABEL[prazo.prioridade]}`}
      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${
        urgent
          ? "border-red-300 bg-red-50 text-red-700"
          : "border-indigo-300 bg-indigo-50 text-indigo-700"
      }`}
    >
      <Landmark size={compact ? 10 : 12} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        {prazo.hora && <span className="mr-1 font-bold">{prazo.hora}</span>}
        {prazo.titulo}
        {!compact && prazo.empresaNome && <span className="opacity-60"> · {prazo.empresaNome}</span>}
      </span>
      <span className="shrink-0 rounded bg-white/70 px-1 text-[9px] font-bold uppercase">KRAST7</span>
    </div>
  );

  return client ? <Link href={`/clientes/${client.id}`}>{body}</Link> : body;
}
