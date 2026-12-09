"use client";

import { useState } from "react";
import Link from "next/link";
import { differenceInCalendarDays } from "date-fns";
import { useClientStore } from "@/lib/clientStore";
import { Krast7Prazo, KRAST7_PRIORIDADE_LABEL } from "@/lib/krast7AgendaStore";
import { Landmark, ChevronDown } from "lucide-react";

function onlyDigits(v: string | null) {
  return (v ?? "").replace(/\D/g, "");
}

function useClientFor(cnpj: string | null) {
  const clients = useClientStore((s) => s.clients);
  if (!cnpj) return undefined;
  return clients.find((c) => onlyDigits(c.cnpj) && onlyDigits(c.cnpj) === onlyDigits(cnpj));
}

export default function Krast7Chip({ prazo, compact = false }: { prazo: Krast7Prazo; compact?: boolean }) {
  const client = useClientFor(prazo.cnpj);
  // DAS é recorrente e sempre "alta" — só vira vermelho quando está perto de vencer.
  const urgent =
    prazo.origem === "das"
      ? differenceInCalendarDays(new Date(prazo.data + "T00:00:00"), new Date()) <= 3
      : prazo.prioridade === "urgente" || prazo.prioridade === "alta";

  const body = (
    <div
      title={`KRAST7 · ${prazo.titulo}${prazo.empresaNome ? ` · ${prazo.empresaNome}` : ""} · prioridade ${KRAST7_PRIORIDADE_LABEL[prazo.prioridade]}`}
      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${
        urgent ? "border-red-300 bg-red-50 text-red-700" : "border-indigo-300 bg-indigo-50 text-indigo-700"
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

/** Vários DAS no mesmo dia viram uma linha só, que abre a lista de empresas. */
export function Krast7DasGroup({
  prazos,
  compact = false,
  defaultOpen = false,
  onClick,
}: {
  prazos: Krast7Prazo[];
  compact?: boolean;
  defaultOpen?: boolean;
  onClick?: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (prazos.length === 0) return null;
  const urgent = differenceInCalendarDays(new Date(prazos[0].data + "T00:00:00"), new Date()) <= 3;

  return (
    <div className="flex flex-col gap-1">
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (onClick) onClick();
          else setOpen((o) => !o);
        }}
        title="Vencimentos de DAS (Simples Nacional / MEI) — clique pra ver as empresas"
        className={`flex w-full items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[11px] font-medium ${
          urgent ? "border-red-300 bg-red-50 text-red-700" : "border-indigo-300 bg-indigo-50 text-indigo-700"
        }`}
      >
        <Landmark size={compact ? 10 : 12} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          DAS · {prazos.length} {prazos.length === 1 ? "empresa" : "empresas"}
        </span>
        <span className="shrink-0 rounded bg-white/70 px-1 text-[9px] font-bold uppercase">KRAST7</span>
        <ChevronDown size={11} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="flex flex-col gap-1 pl-2">
          {prazos.map((p) => (
            <Krast7Chip key={p.id} prazo={p} compact />
          ))}
        </div>
      )}
    </div>
  );
}
