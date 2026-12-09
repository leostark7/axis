"use client";

import { useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useKrast7AgendaStore, Krast7Prazo } from "@/lib/krast7AgendaStore";
import { Landmark } from "lucide-react";

function onlyDigits(v: string | null) {
  return (v ?? "").replace(/\D/g, "");
}

function useClientKrast7(cnpj: string | null) {
  const prazos = useKrast7AgendaStore((s) => s.prazos);
  const pendencias = useKrast7AgendaStore((s) => s.pendencias);
  const available = useKrast7AgendaStore((s) => s.available);
  return useMemo(() => {
    const digits = onlyDigits(cnpj);
    if (!digits) return { available, prazos: [] as Krast7Prazo[], pendencias: [] };
    return {
      available,
      prazos: prazos.filter((p) => onlyDigits(p.cnpj) === digits).sort((a, b) => a.data.localeCompare(b.data)),
      pendencias: pendencias.filter((p) => onlyDigits(p.cnpj) === digits),
    };
  }, [cnpj, prazos, pendencias, available]);
}

function dia(data: string) {
  return format(new Date(data + "T00:00:00"), "d 'de' MMM", { locale: ptBR });
}

function competenciaLabel(c: string) {
  return `${c.slice(5)}/${c.slice(0, 4)}`;
}

/** Situação do cliente no KRAST7: próximos prazos e etapas de fechamento pendentes. */
export default function Krast7ClientPanel({ cnpj, print = false }: { cnpj: string | null; print?: boolean }) {
  const { available, prazos, pendencias } = useClientKrast7(cnpj);

  if (!available || !cnpj) return null;

  return (
    <div className={print ? "mb-6" : "glass mb-6 rounded-2xl p-5"}>
      <h2 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#101a2e]/50">
        <Landmark size={13} />
        Situação fiscal no KRAST7
      </h2>

      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#101a2e]/40">Próximos prazos</p>
      <div className="mb-4 flex flex-col gap-1.5">
        {prazos.length === 0 && <p className="text-xs text-[#101a2e]/40">Nenhum prazo pendente no KRAST7.</p>}
        {prazos.slice(0, print ? 6 : 8).map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-2 rounded-lg bg-[#101a2e]/[0.03] px-3 py-2 text-xs"
          >
            <span className="min-w-0 flex-1 truncate font-medium text-[#101a2e]">{p.titulo}</span>
            <span className="shrink-0 text-[#101a2e]/50">
              {dia(p.data)}
              {p.hora ? ` · ${p.hora}` : ""}
            </span>
          </div>
        ))}
      </div>

      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#101a2e]/40">
        Fechamento mensal pendente
      </p>
      <div className="flex flex-col gap-1.5">
        {pendencias.length === 0 && (
          <p className="text-xs text-[#101a2e]/40">Nenhuma etapa de fechamento pendente.</p>
        )}
        {pendencias.map((p, i) => (
          <div
            key={`${p.competencia}-${p.etapa}-${i}`}
            className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs"
          >
            <span className="min-w-0 flex-1 truncate font-medium text-amber-800">
              {p.etapa} · {competenciaLabel(p.competencia)}
            </span>
            <span className="shrink-0 text-amber-700/70">
              {p.diasParado === 0 ? "hoje" : `parada há ${p.diasParado}d`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
